using System.Collections.Concurrent;
using Backend.Data;
using Backend.Hubs;
using Backend.Models;
using Backend.Services;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace Backend.Game;

// In memory only: a server restart loses running games (the host sees "interrupted").
public sealed class GameEngine(
    IHubContext<GameHub> hub,
    IServiceScopeFactory scopes,
    PlayerPresence presence,
    TimeProvider time,
    ILogger<GameEngine> logger)
{
    public const string NotRunning = "This game isn't running. It may have been interrupted by a server restart.";

    private readonly ConcurrentDictionary<string, LiveGame> games = new();

    public bool IsRunning(string code) => games.ContainsKey(Normalize(code));

    public HostGame? GetHostView(string code) => games.TryGetValue(Normalize(code), out var game) ? game.HostView : null;

    public async Task StartAsync(string code)
    {
        code = Normalize(code);
        List<Question> questions;
        List<Player> players;
        int seconds, maxPoints;
        bool shuffle;

        using (var scope = scopes.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<QuizRoomDbContext>();
            var room = await db.Rooms
                .AsNoTracking()
                .Include(r => r.Quiz).ThenInclude(q => q.Questions)
                .Include(r => r.Players)
                .FirstAsync(r => r.Code == code);
            questions = room.Quiz.Questions.OrderBy(q => q.Id).Select(q => q.ToModel()).ToList();
            players = room.Players.OrderBy(p => p.Id).Select(p => p.ToModel()).ToList();
            seconds = room.Quiz.SecondsPerQuestion;
            maxPoints = room.Quiz.MaxPoints;
            shuffle = room.Quiz.IsRandomized;
        }

        if (shuffle)
        {
            var shuffled = questions.ToArray();
            Random.Shared.Shuffle(shuffled);
            questions = [.. shuffled];
        }

        var game = new LiveGame(code, questions, seconds, maxPoints, players,
            hub, scopes, presence, time, logger, onFinished: () => games.TryRemove(code, out _));
        if (!games.TryAdd(code, game)) return; // double start: keep the first

        // Snapshot the played order so results survive later quiz edits.
        using (var scope = scopes.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<QuizRoomDbContext>();
            db.RoomQuestions.AddRange(questions.Select((q, i) => new RoomQuestionEntity
            {
                RoomCode = code,
                Number = i + 1,
                Text = q.Text,
                Options = [.. q.Options],
                CorrectIndex = q.CorrectIndex,
            }));
            await db.SaveChangesAsync();
        }

        await game.StartAsync();
    }

    public Task<string?> NextAsync(string code) => Run(code, g => g.NextAsync());
    public Task<string?> ShowScoreboardAsync(string code) => Run(code, g => g.ShowScoreboardAsync());
    public Task<string?> FinishAsync(string code) => Run(code, g => g.FinishAsync());

    public async Task<bool> SubmitAnswerAsync(string code, int playerId, int index)
    {
        if (!games.TryGetValue(Normalize(code), out var game)) return false;
        await game.SubmitAnswerAsync(playerId, index);
        return true;
    }

    public Task PlayerConnectedAsync(string code, int playerId) =>
        games.TryGetValue(Normalize(code), out var game) ? game.PlayerConnectedAsync(playerId) : Task.CompletedTask;

    public Task PlayerDisconnectedAsync(string code, int playerId) =>
        games.TryGetValue(Normalize(code), out var game) ? game.PlayerDisconnectedAsync(playerId) : Task.CompletedTask;

    private Task<string?> Run(string code, Func<LiveGame, Task<string?>> action) =>
        games.TryGetValue(Normalize(code), out var game) ? action(game) : Task.FromResult<string?>(NotRunning);

    private static string Normalize(string code) => code.Trim().ToUpperInvariant();
}
