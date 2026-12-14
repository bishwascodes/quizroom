using Backend.Data;
using Backend.Models;
using Backend.Services;

namespace Backend.Endpoints;

public record JoinRoomRequest(string? Nickname, PlayerColorId ColorId);

public record LeaveRoomRequest(string? Token);

// Token is secret: sent only to the player who joined.
public record JoinedPlayer(int Id, string Nickname, PlayerColorId ColorId, string Token);

public static class RoomEndpoints
{
    public static void MapRoomEndpoints(this IEndpointRouteBuilder app)
    {
        var rooms = app.MapGroup("/api/rooms").WithTags("Rooms");

        rooms.MapGet("/{code}", async (string code, RoomStore store) =>
                await store.FindAsync(code) is { } room ? Results.Ok(room) : Results.NotFound())
            .WithName("GetRoom")
            .Produces<Room>()
            .Produces(StatusCodes.Status404NotFound);

        rooms.MapPost("/{code}/players", async (string code, JoinRoomRequest request, RoomStore store, SessionNotifier notifier) =>
                await store.JoinAsync(code, request.Nickname, request.ColorId) switch
                {
                    JoinResult.Joined j => await NotifyHost(notifier, code,
                        Results.Ok(new JoinedPlayer(j.Player.Id, j.Player.Nickname, j.Player.ColorId, j.Token))),
                    JoinResult.RoomNotFound => Results.NotFound(),
                    JoinResult.RoomClosed c => Results.Problem(
                        statusCode: StatusCodes.Status409Conflict,
                        title: c.Status == RoomStatus.Finished ? "This game has finished." : "This game has already started."),
                    JoinResult.InvalidNickname n => Results.Problem(
                        statusCode: n.Problem == NicknameProblem.Taken
                            ? StatusCodes.Status409Conflict
                            : StatusCodes.Status400BadRequest,
                        title: NicknameValidator.Message(n.Problem)),
                    _ => Results.StatusCode(StatusCodes.Status500InternalServerError),
                })
            .WithName("JoinRoom")
            .Produces<JoinedPlayer>()
            .Produces(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict);

        // Token, not nickname, so nobody can remove someone else.
        rooms.MapPost("/{code}/players/leave", async (string code, LeaveRoomRequest request, RoomStore store, SessionNotifier notifier) =>
            {
                switch (await store.LeaveAsync(code, request.Token))
                {
                    case LeaveResult.Left left:
                        await notifier.PlayerLeftAsync(code, left.PlayerId);
                        return Results.NoContent();
                    case LeaveResult.GameStarted:
                        return Results.Problem(
                            statusCode: StatusCodes.Status409Conflict,
                            title: "The game has already started, so you stay in its results.");
                    default:
                        return Results.NotFound();
                }
            })
            .WithName("LeaveRoom")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
    }

    private static async Task<IResult> NotifyHost(SessionNotifier notifier, string code, IResult result)
    {
        await notifier.SessionChangedAsync(code);
        return result;
    }
}
