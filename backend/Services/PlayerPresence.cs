using System.Collections.Concurrent;

namespace Backend.Services;

// Counted per connection, so a player with two tabs stays connected until both close.
public sealed class PlayerPresence
{
    private readonly ConcurrentDictionary<(string Code, int PlayerId), int> connections = new();

    public void Connected(string code, int playerId) =>
        connections.AddOrUpdate((code, playerId), 1, (_, count) => count + 1);

    public void Disconnected(string code, int playerId) =>
        connections.AddOrUpdate((code, playerId), 0, (_, count) => Math.Max(count - 1, 0));

    public bool IsConnected(string code, int playerId) =>
        connections.TryGetValue((code, playerId), out var count) && count > 0;
}
