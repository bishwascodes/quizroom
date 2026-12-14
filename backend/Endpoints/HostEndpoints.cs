using System.Security.Claims;
using Backend.Data;
using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Endpoints;

// Another host's quiz looks exactly like one that doesn't exist (404).
public static class HostEndpoints
{
    public static void MapHostEndpoints(this IEndpointRouteBuilder app)
    {
        var host = app.MapGroup("/api/host").WithTags("Host").RequireAuthorization();

        host.MapGet("/quizzes", async (ClaimsPrincipal user, QuizRoomDbContext db) =>
            {
                var hostId = user.GetHostId();
                var quizzes = await db.Quizzes
                    .AsNoTracking()
                    .Where(q => q.HostId == hostId && q.DeletedAt == null)
                    .Select(q => new HostQuizSummary(
                        q.Id,
                        q.Title,
                        q.Category,
                        q.Questions.Count,
                        q.SecondsPerQuestion,
                        q.Pacing,
                        q.IsRandomized,
                        q.CreatedAt,
                        q.Rooms.Where(r => r.Status == RoomStatus.Finished).Max(r => r.FinishedAt),
                        q.Rooms
                            .Where(r => r.Status != RoomStatus.Finished)
                            .OrderByDescending(r => r.CreatedAt)
                            .Select(r => new LiveSession(r.Code, r.Status, r.Players.Count))
                            .FirstOrDefault()))
                    .ToListAsync();

                return quizzes
                    .OrderByDescending(q => q.LiveSession is not null)
                    .ThenByDescending(q => q.CreatedAt)
                    .ToList();
            })
            .WithName("MyQuizzes")
            .Produces<List<HostQuizSummary>>();

        host.MapGet("/games", async (string? status, ClaimsPrincipal user, QuizRoomDbContext db) =>
            {
                if (status is not (null or "finished"))
                    return Results.Problem(statusCode: StatusCodes.Status400BadRequest, title: "Only status=finished is supported.");

                var hostId = user.GetHostId();
                // Includes games of deleted quizzes on purpose.
                var games = await db.Rooms
                    .AsNoTracking()
                    .Where(r => r.Quiz.HostId == hostId && r.Status == RoomStatus.Finished && r.FinishedAt != null)
                    .OrderByDescending(r => r.FinishedAt)
                    .Select(r => new CompletedGame(
                        r.Code,
                        r.QuizId,
                        r.Quiz.Title,
                        r.FinishedAt!.Value,
                        r.Players.Count,
                        r.Players
                            .Where(p => p.FinalScore != null)
                            .OrderByDescending(p => p.FinalScore)
                            .ThenBy(p => p.Id)
                            .Select(p => new GameWinner(p.Nickname, p.FinalScore!.Value))
                            .FirstOrDefault()))
                    .ToListAsync();
                return Results.Ok(games);
            })
            .WithName("MyGames")
            .Produces<List<CompletedGame>>()
            .ProducesProblem(StatusCodes.Status400BadRequest);

        // Soft delete, so past games keep their quiz.
        host.MapDelete("/quizzes/{id:int}", async (int id, ClaimsPrincipal user, QuizRoomDbContext db) =>
            {
                var hostId = user.GetHostId();
                var quiz = await db.Quizzes
                    .FirstOrDefaultAsync(q => q.Id == id && q.HostId == hostId && q.DeletedAt == null);
                if (quiz is null) return Results.NotFound();

                var hasLiveSession = await db.Rooms.AnyAsync(r => r.QuizId == id && r.Status != RoomStatus.Finished);
                if (hasLiveSession)
                    return Results.Problem(
                        statusCode: StatusCodes.Status409Conflict,
                        title: "This quiz has a live session. End the session before deleting the quiz.");

                quiz.DeletedAt = DateTime.UtcNow;
                await db.SaveChangesAsync();
                return Results.NoContent();
            })
            .WithName("DeleteQuiz")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
    }

    public static int GetHostId(this ClaimsPrincipal user) =>
        int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;
}
