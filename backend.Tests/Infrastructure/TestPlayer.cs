using System.Collections.Concurrent;
using System.Text.Json;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.Extensions.DependencyInjection;

namespace Backend.Tests.Infrastructure;

public sealed class TestPlayer : IAsyncDisposable
{
    private readonly HubConnection connection;
    private readonly ConcurrentQueue<JsonElement> events = new();

    public int Id { get; private set; }
    public string Nickname { get; }

    private TestPlayer(HubConnection connection, string nickname)
    {
        this.connection = connection;
        Nickname = nickname;
        connection.On<JsonElement>("ServerEvent", e => events.Enqueue(e));
    }

    public static async Task<TestPlayer> JoinAsync(QuizRoomApp app, string code, string nickname)
    {
        var joined = await app.NewClient().JoinAsync(code, nickname);

        var connection = new HubConnectionBuilder()
            .WithUrl(new Uri(app.Server.BaseAddress, "/hubs/game"), options =>
            {
                // the in-memory test server has no real sockets, so use long polling via its handler
                options.Transports = HttpTransportType.LongPolling;
                options.HttpMessageHandlerFactory = _ => app.Server.CreateHandler();
            })
            .AddJsonProtocol(options => options.PayloadSerializerOptions = QuizRoomApp.CreateJsonOptions())
            .Build();

        var player = new TestPlayer(connection, nickname) { Id = joined.Id };
        await connection.StartAsync();
        await connection.InvokeAsync<JsonElement>("JoinGame", code, joined.Token);
        return player;
    }

    public Task AnswerAsync(int index) => connection.InvokeAsync("SubmitAnswer", index);

    public List<JsonElement> Received(string type) =>
        events.Where(e => e.GetProperty("type").GetString() == type).ToList();

    // waits in real time, not on the fake game clock
    public async Task<JsonElement> WaitForAsync(string type, int n = 1)
    {
        var deadline = DateTime.UtcNow.AddSeconds(5);
        while (DateTime.UtcNow < deadline)
        {
            var matching = Received(type);
            if (matching.Count >= n) return matching[n - 1];
            await Task.Delay(20);
        }
        throw new TimeoutException($"{Nickname} never received '{type}' #{n}. Got: " +
            string.Join(", ", events.Select(e => e.GetProperty("type").GetString())));
    }

    public async ValueTask DisposeAsync() => await connection.DisposeAsync();
}
