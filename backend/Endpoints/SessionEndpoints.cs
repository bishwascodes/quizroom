using System.Security.Claims;
using System.Security.Cryptography;
using Backend.Data;
using Backend.Game;
using Backend.Models;
using Backend.Services;
using Microsoft.EntityFrameworkCore;

namespace Backend.Endpoints;

public static class SessionEndpoints
{
    // No 0/O, 1/I/L: codes are read off a projector and typed on phones.
    private const string CodeAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private const int CodeLength = 6;

    public static void MapSessionEndpoints(this IEndpointRouteBuilder app)
    {
        var host = app.MapGroup("/api/host").WithTags("Host sessions").RequireAuthorization();

        host.MapPost("/quizzes/{id:int}/sessions", async (
                int id, ClaimsPrincipal user, QuizRoomDbContext db, HostSessionReader sessions) =>
            {
                var hostId = user.GetHostId();
                var quiz = await db.Quizzes
                    .AsNoTracking()
                    .Where(q => q.Id == id && q.HostId == hostId && q.DeletedAt == null)
                    .Select(q => new { q.Id, QuestionCount = q.Questions.Count })
                    .FirstOrDefaultAsync();
                if (quiz is null) return Results.NotFound();
                if (quiz.QuestionCount == 0)
                    return Problem(StatusCodes.Status400BadRequest, "Add at least one question before hosting this quiz.");

                var live = await db.Rooms
                    .Where(r => r.QuizId == id && r.Status != RoomStatus.Finished)
                    .Select(r => r.Code)
                    .FirstOrDefaultAsync();
                if (live is not null)
                    return Problem(StatusCodes.Status409Conflict, $"This quiz already has a live session ({live}).", live);

                var room = new RoomEntity
                {
                    Code = await NewCodeAsync(db),
                    QuizId = id,
                    Status = RoomStatus.Lobby,
                    CreatedAt = DateTime.UtcNow,
                };
                db.Rooms.Add(room);
                await db.SaveChangesAsync();

                var session = await sessions.ReadAsync(room.Code);
                return Results.Created($"/api/host/sessions/{room.Code}", session);
            })
            .WithName("CreateSession")
            .Produces<HostSession>(StatusCodes.Status201Created)
            .Produces(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict);

        host.MapGet("/sessions/{code}", async (string code, ClaimsPrincipal user, HostSessionReader sessions) =>
                await sessions.ReadAsync(code, user.GetHostId()) is { } session
                    ? Results.Ok(session)
                    : Results.NotFound())
            .WithName("GetSession")
            .Produces<HostSession>()
            .Produces(StatusCodes.Status404NotFound);

        host.MapPost("/sessions/{code}/start", async (
                string code, ClaimsPrincipal user, QuizRoomDbContext db, GameEngine engine, HostSessionReader sessions) =>
            {
                var room = await FindOwnRoomAsync(db, code, user.GetHostId());
                if (room is null) return Results.NotFound();
                if (room.Status != RoomStatus.Lobby)
                    return Problem(StatusCodes.Status409Conflict,
                        room.Status == RoomStatus.Finished ? "This session has ended." : "This quiz has already started.");
                if (!await db.Players.AnyAsync(p => p.RoomCode == room.Code))
                    return Problem(StatusCodes.Status409Conflict, "Wait for at least one player to join.");

                room.Status = RoomStatus.InProgress;
                room.StartedAt = DateTime.UtcNow;
                room.CurrentQuestion = 1;
                await db.SaveChangesAsync();

                await engine.StartAsync(room.Code);
                return Results.Ok(await sessions.ReadAsync(room.Code));
            })
            .WithName("StartSession")
            .Produces<HostSession>()
            .Produces(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        MapGameAction(host, "next", "NextQuestion", (engine, code) => engine.NextAsync(code));
        MapGameAction(host, "scoreboard", "ShowScoreboard", (engine, code) => engine.ShowScoreboardAsync(code));
        MapGameAction(host, "finish", "FinishGame", (engine, code) => engine.FinishAsync(code));

        // A lobby that never started is deleted; a started game is marked finished.
        host.MapPost("/sessions/{code}/end", async (
                string code, ClaimsPrincipal user, QuizRoomDbContext db, GameEngine engine, SessionNotifier notifier) =>
            {
                var room = await FindOwnRoomAsync(db, code, user.GetHostId());
                if (room is null) return Results.NotFound();

                switch (room.Status)
                {
                    case RoomStatus.Lobby:
                        db.Rooms.Remove(room); // cascades to its players
                        await db.SaveChangesAsync();
                        await notifier.RoomClosedAsync(room.Code);
                        break;
                    case RoomStatus.InProgress when engine.IsRunning(room.Code):
                        await engine.FinishAsync(room.Code);
                        break;
                    case RoomStatus.InProgress: // interrupted: no scores to save
                        room.Status = RoomStatus.Finished;
                        room.FinishedAt = DateTime.UtcNow;
                        room.CurrentQuestion = null;
                        await db.SaveChangesAsync();
                        break;
                    case RoomStatus.Finished:
                        return Results.NoContent();
                }

                await notifier.SessionEndedAsync(room.Code);
                return Results.NoContent();
            })
            .WithName("EndSession")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status404NotFound);
    }

    private static void MapGameAction(
        RouteGroupBuilder host, string action, string name, Func<GameEngine, string, Task<string?>> run) =>
        host.MapPost($"/sessions/{{code}}/{action}", async (
                string code, ClaimsPrincipal user, QuizRoomDbContext db, GameEngine engine, HostSessionReader sessions) =>
            {
                var room = await FindOwnRoomAsync(db, code, user.GetHostId());
                if (room is null) return Results.NotFound();
                if (room.Status != RoomStatus.InProgress)
                    return Problem(StatusCodes.Status409Conflict,
                        room.Status == RoomStatus.Lobby ? "Start the quiz first." : "This game has already ended.");
                if (await run(engine, room.Code) is { } problem)
                    return Problem(StatusCodes.Status409Conflict, problem);
                return Results.Ok(await sessions.ReadAsync(room.Code));
            })
            .WithName(name)
            .Produces<HostSession>()
            .Produces(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

    private static Task<RoomEntity?> FindOwnRoomAsync(QuizRoomDbContext db, string code, int hostId)
    {
        var normalized = code.Trim().ToUpperInvariant();
        return db.Rooms.FirstOrDefaultAsync(r => r.Code == normalized && r.Quiz.HostId == hostId);
    }

    private static async Task<string> NewCodeAsync(QuizRoomDbContext db)
    {
        // 31^6 ~ 887 million codes, so a clash is rare; just retry.
        while (true)
        {
            var code = RandomNumberGenerator.GetString(CodeAlphabet, CodeLength);
            if (!await db.Rooms.AnyAsync(r => r.Code == code)) return code;
        }
    }

    // liveCode tells the client which session already exists.
    private static IResult Problem(int status, string message, string? liveCode = null) =>
        Results.Problem(
            statusCode: status,
            title: message,
            extensions: liveCode is null ? null : new Dictionary<string, object?> { ["code"] = liveCode });
}
