using Backend.Data;
using Backend.Endpoints;
using Backend.Game;
using Backend.Models;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Backend.Hubs;

public class GameHub(RoomStore store, HostSessionReader sessions, GameEngine engine, PlayerPresence presence) : Hub
{
    public const string EventMethod = "ServerEvent";

    public const string SessionUpdatedMethod = "SessionUpdated";
    public const string SessionEndedMethod = "SessionEnded";

    private const string RoomCodeKey = "roomCode";
    private const string PlayerIdKey = "playerId";

    // The token from the join request proves who's connecting, not the nickname.
    public async Task<Player> JoinGame(string roomCode, string token)
    {
        var room = await store.FindAsync(roomCode) ?? throw new HubException("Room not found.");
        var player = await store.FindPlayerByTokenAsync(room.Code, token)
            ?? throw new HubException("Join the room with a nickname first.");
        if (room.Status == RoomStatus.Finished) throw new HubException("This game has finished.");
        if (room.Status == RoomStatus.InProgress && !engine.IsRunning(room.Code))
            throw new HubException("This game was interrupted. Ask the host to start a new one.");

        Context.Items[RoomCodeKey] = room.Code;
        Context.Items[PlayerIdKey] = player.Id;
        await Groups.AddToGroupAsync(Context.ConnectionId, GroupName(room.Code));
        await Groups.AddToGroupAsync(Context.ConnectionId, PlayerGroupName(room.Code, player.Id));
        presence.Connected(room.Code, player.Id);

        if (room.Status == RoomStatus.Lobby)
            await Clients.OthersInGroup(GroupName(room.Code)).SendAsync(EventMethod, new PlayerJoinedEvent(player));
        else
            await engine.PlayerConnectedAsync(room.Code, player.Id);

        return player;
    }

    public async Task SubmitAnswer(int index)
    {
        if (Context.Items[RoomCodeKey] is not string code || Context.Items[PlayerIdKey] is not int playerId)
            throw new HubException("Call JoinGame first.");
        if (!await engine.SubmitAnswerAsync(code, playerId, index))
            throw new HubException("No question is open.");
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (Context.Items[RoomCodeKey] is string code && Context.Items[PlayerIdKey] is int playerId)
        {
            presence.Disconnected(code, playerId);
            await engine.PlayerDisconnectedAsync(code, playerId);
        }
        await base.OnDisconnectedAsync(exception);
    }

    // Called again on reconnect; returns current state so nothing missed offline is lost.
    [Authorize]
    public async Task<HostSession> WatchSession(string code)
    {
        var hostId = Context.User?.GetHostId() ?? 0;
        var session = await sessions.ReadAsync(code, hostId) ?? throw new HubException("Session not found.");
        await Groups.AddToGroupAsync(Context.ConnectionId, HostGroupName(session.Code));
        return session;
    }

    public static string GroupName(string roomCode) => $"room:{roomCode.ToUpperInvariant()}";

    // A group, not a connection id: the player may have more than one tab open.
    public static string PlayerGroupName(string roomCode, int playerId) => $"player:{roomCode.ToUpperInvariant()}:{playerId}";

    // Players are never in this group.
    public static string HostGroupName(string roomCode) => $"host:{roomCode.ToUpperInvariant()}";
}
