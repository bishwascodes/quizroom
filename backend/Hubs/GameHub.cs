using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.SignalR;

namespace Backend.Hubs;

/// <summary>
/// Real-time connection for a game, mapped at /hubs/game.
///
/// Players call:   JoinGame(roomCode, nickname), SubmitAnswer(index)
/// Server pushes:  "ServerEvent" with one of the records in Models/ServerEvents.cs
///
/// This is what useGame will use in place of MockGameServer:
///   connection.on("ServerEvent", dispatch)
///   connection.invoke("SubmitAnswer", index)
/// </summary>
public class GameHub(RoomStore store) : Hub
{
    public const string EventMethod = "ServerEvent";

    private const string RoomCodeKey = "roomCode";
    private const string PlayerIdKey = "playerId";

    /// <summary>
    /// Connects a player who already joined through POST /api/rooms/{code}/players.
    /// Puts this connection in the room's group and tells the others someone arrived.
    /// </summary>
    public async Task<Player> JoinGame(string roomCode, string nickname)
    {
        var room = await store.FindAsync(roomCode) ?? throw new HubException("Room not found.");
        var player = await store.FindPlayerAsync(room.Code, nickname)
            ?? throw new HubException("Join the room with a nickname first.");

        Context.Items[RoomCodeKey] = room.Code;
        Context.Items[PlayerIdKey] = player.Id;
        await Groups.AddToGroupAsync(Context.ConnectionId, GroupName(room.Code));

        await Clients.OthersInGroup(GroupName(room.Code))
            .SendAsync(EventMethod, new PlayerJoinedEvent(player));

        return player;
    }

    /// <summary>The one thing a player sends during a game.</summary>
    public Task SubmitAnswer(int index)
    {
        if (Context.Items[RoomCodeKey] is not string)
            throw new HubException("Call JoinGame first.");

        // TODO: hand the answer to the game session for this room once the
        // game loop (get-ready → question → result) runs on the server.
        throw new HubException("No question is open.");
    }

    public static string GroupName(string roomCode) => $"room:{roomCode.ToUpperInvariant()}";
}
