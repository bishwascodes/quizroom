using Backend.Data;
using Backend.Models;
using Backend.Services;

namespace Backend.Endpoints;

public record JoinRoomRequest(string? Nickname, PlayerColorId ColorId);

public static class RoomEndpoints
{
    public static void MapRoomEndpoints(this IEndpointRouteBuilder app)
    {
        var rooms = app.MapGroup("/api/rooms").WithTags("Rooms");

        // Used by the nickname page and the play page (useRoom in frontend/src/api/rooms.ts).
        rooms.MapGet("/{code}", async (string code, RoomStore store) =>
                await store.FindAsync(code) is { } room ? Results.Ok(room) : Results.NotFound())
            .WithName("GetRoom")
            .Produces<Room>()
            .Produces(StatusCodes.Status404NotFound);

        // "Join lobby" on the nickname page (useJoinRoom in frontend/src/api/rooms.ts).
        // Afterwards the player connects to /hubs/game and calls JoinGame(code, nickname).
        rooms.MapPost("/{code}/players", async (string code, JoinRoomRequest request, RoomStore store) =>
                await store.JoinAsync(code, request.Nickname, request.ColorId) switch
                {
                    JoinResult.Joined j => Results.Ok(j.Player),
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
            .Produces<Player>()
            .Produces(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict);
    }
}
