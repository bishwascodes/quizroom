using Backend.Data;
using Backend.Hubs;
using Backend.Models;
using Backend.Services;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace Backend.Game;

// All state changes go through `gate` so answers, timers and host actions never interleave.
public sealed class LiveGame
{
    private const int GetReadySeconds = 3;

    private readonly SemaphoreSlim gate = new(1, 1);
    private readonly IHubContext<GameHub> hub;
    private readonly IServiceScopeFactory scopes;
    private readonly PlayerPresence presence;
    private readonly TimeProvider time;
    private readonly ILogger logger;
    private readonly Action onFinished;

    private readonly List<Question> questions;
    private readonly int secondsPerQuestion;
    private readonly int maxPoints;
    private readonly Dictionary<int, PlayerState> players;

    private LiveGamePhase phase;
    private int index; // 0-based
    private long phaseEndsAt; // Unix ms
    private long questionOpenedAt; // Unix ms
    private readonly Dictionary<int, Answer> answers = [];
    private readonly HashSet<int> expected = []; // players the question waits for
    private bool scoreboardShown;
    private bool finished;
    private int version; // bumped on every phase change, so stale timers do nothing

    private volatile HostGame? hostView;

    public string Code { get; }

    // Read without the lock: it's replaced, never mutated.
    public HostGame? HostView => hostView;

    private readonly record struct Answer(int Index, int TimeMs);

    private sealed class PlayerState(int id, string nickname)
    {
        public int Id { get; } = id;
        public string Nickname { get; } = nickname;
        public int Score { get; set; }
        public int CorrectCount { get; set; }
        public List<int> AnswerTimesMs { get; } = [];
        public int? LastRank { get; set; }
        // Resent if the player reconnects before the next question.
        public QuestionResultEvent? LastResult { get; set; }
    }

    public LiveGame(
        string code,
        List<Question> questions,
        int secondsPerQuestion,
        int maxPoints,
        IEnumerable<Player> players,
        IHubContext<GameHub> hub,
        IServiceScopeFactory scopes,
        PlayerPresence presence,
        TimeProvider time,
        ILogger logger,
        Action onFinished)
    {
        Code = code;
        this.questions = questions;
        this.secondsPerQuestion = secondsPerQuestion;
        this.maxPoints = maxPoints;
        this.players = players.ToDictionary(p => p.Id, p => new PlayerState(p.Id, p.Nickname));
        this.hub = hub;
        this.scopes = scopes;
        this.presence = presence;
        this.time = time;
        this.logger = logger;
        this.onFinished = onFinished;
    }

    public Task StartAsync() => Locked(() => BeginGetReadyAsync(0));

    // Host actions return why they can't run, or null on success.
    public Task<string?> NextAsync() => Locked(async () =>
    {
        if (finished) return "The game has ended.";
        if (phase != LiveGamePhase.Closed) return "Wait until the question closes.";
        if (IsLastQuestion) return "That was the last question. Finish the quiz to show the final results.";
        await BeginGetReadyAsync(index + 1);
        return (string?)null;
    });

    public Task<string?> ShowScoreboardAsync() => Locked(async () =>
    {
        if (finished) return "The game has ended.";
        if (phase != LiveGamePhase.Closed) return "The scoreboard can be shown once the question closes.";
        if (scoreboardShown) return null;

        scoreboardShown = true;
        var board = BuildLeaderboard();
        foreach (var player in players.Values)
            await ToPlayerAsync(player.Id, new ScoreboardEvent(index + 1, ForPlayer(board, player.Id), IsLastQuestion));
        await NotifyHostAsync();
        return (string?)null;
    });

    // Also used to end early: a question still open is not scored.
    public Task<string?> FinishAsync() => Locked(async () =>
    {
        if (finished) return "The game has already ended.";
        var questionsPlayed = phase == LiveGamePhase.Closed ? index + 1 : index;
        finished = true;
        version++;

        var board = BuildLeaderboard();
        await SaveFinalScoresAsync(board);
        foreach (var player in players.Values)
        {
            var mine = board.First(e => e.PlayerId == player.Id);
            var stats = new GameStats(
                mine.Rank,
                players.Count,
                player.CorrectCount,
                questionsPlayed,
                player.AnswerTimesMs.Count > 0 ? player.AnswerTimesMs.Average() : null);
            await ToPlayerAsync(player.Id, new GameOverEvent(ForPlayer(board, player.Id), stats));
        }

        hostView = null;
        onFinished();
        await NotifyHostAsync();
        return (string?)null;
    });

    // Late, repeated or invalid answers are silently ignored.
    public Task SubmitAnswerAsync(int playerId, int answerIndex) => Locked(async () =>
    {
        var now = Now();
        if (finished || phase != LiveGamePhase.Question || !players.ContainsKey(playerId)) return;
        if (answers.ContainsKey(playerId) || now >= phaseEndsAt) return;
        if (answerIndex < 0 || answerIndex >= Current.Options.Count) return;

        var answer = new Answer(answerIndex, (int)(now - questionOpenedAt));
        answers[playerId] = answer;
        expected.Add(playerId);

        await ToPlayerAsync(playerId, new AnswerAcceptedEvent(answer.Index, answer.TimeMs));
        await ToRoomAsync(new AnswerCountEvent(answers.Count, expected.Count));
        if (EveryoneAnswered) await CloseQuestionAsync();
        else await NotifyHostAsync();
    });

    // Resend the current screen so a mid-game reload lands in the right place.
    public Task PlayerConnectedAsync(int playerId) => Locked(async () =>
    {
        if (finished || !players.TryGetValue(playerId, out var player)) return;

        switch (phase)
        {
            case LiveGamePhase.GetReady:
                await ToPlayerAsync(playerId, new GetReadyEvent(index + 1, GetReadySeconds, phaseEndsAt));
                break;

            case LiveGamePhase.Question:
                var isNew = !answers.ContainsKey(playerId) && expected.Add(playerId);
                await ToPlayerAsync(playerId, QuestionStarted());
                if (answers.TryGetValue(playerId, out var answer))
                    await ToPlayerAsync(playerId, new AnswerAcceptedEvent(answer.Index, answer.TimeMs));
                await ToRoomAsync(new AnswerCountEvent(answers.Count, expected.Count));
                if (isNew) await NotifyHostAsync();
                break;

            case LiveGamePhase.Closed:
                if (scoreboardShown)
                    await ToPlayerAsync(playerId, new ScoreboardEvent(index + 1, ForPlayer(BuildLeaderboard(), playerId), IsLastQuestion));
                else if (player.LastResult is { } result)
                    await ToPlayerAsync(playerId, result);
                break;
        }
    });

    public Task PlayerDisconnectedAsync(int playerId) => Locked(async () =>
    {
        if (finished || phase != LiveGamePhase.Question) return;
        if (presence.IsConnected(Code, playerId) || answers.ContainsKey(playerId)) return;
        if (!expected.Remove(playerId)) return;

        await ToRoomAsync(new AnswerCountEvent(answers.Count, expected.Count));
        if (EveryoneAnswered) await CloseQuestionAsync();
        else await NotifyHostAsync();
    });

    private async Task BeginGetReadyAsync(int questionIndex)
    {
        index = questionIndex;
        phase = LiveGamePhase.GetReady;
        version++;
        answers.Clear();
        expected.Clear();
        scoreboardShown = false;
        phaseEndsAt = Now() + GetReadySeconds * 1000;

        await SaveCurrentQuestionAsync(index + 1);
        await ToRoomAsync(new GetReadyEvent(index + 1, GetReadySeconds, phaseEndsAt));
        await NotifyHostAsync();
        Schedule(TimeSpan.FromSeconds(GetReadySeconds), OpenQuestionAsync);
    }

    private async Task OpenQuestionAsync()
    {
        phase = LiveGamePhase.Question;
        version++;
        questionOpenedAt = Now();
        phaseEndsAt = questionOpenedAt + secondsPerQuestion * 1000;
        foreach (var id in players.Keys)
            if (presence.IsConnected(Code, id)) expected.Add(id);

        await ToRoomAsync(QuestionStarted());
        await NotifyHostAsync();
        Schedule(TimeSpan.FromSeconds(secondsPerQuestion), CloseQuestionAsync);
    }

    private async Task CloseQuestionAsync()
    {
        phase = LiveGamePhase.Closed;
        version++;
        var question = Current;

        var pointsEarned = new Dictionary<int, int>();
        foreach (var (playerId, answer) in answers)
        {
            var player = players[playerId];
            player.AnswerTimesMs.Add(answer.TimeMs);
            if (answer.Index != question.CorrectIndex) continue;
            var points = Scoring.CalculatePoints(answer.TimeMs, secondsPerQuestion * 1000, maxPoints);
            player.Score += points;
            player.CorrectCount++;
            pointsEarned[playerId] = points;
        }

        await SaveAnswersAsync(pointsEarned);

        var board = BuildLeaderboard();
        var playerQuestion = ToPlayerQuestion(question);
        foreach (var entry in board)
        {
            var player = players[entry.PlayerId];
            var answered = answers.TryGetValue(player.Id, out var answer);
            var outcome = !answered ? ResultOutcome.NoAnswer
                : answer.Index == question.CorrectIndex ? ResultOutcome.Correct
                : ResultOutcome.Incorrect;

            var result = new QuestionResult(
                outcome,
                pointsEarned.GetValueOrDefault(player.Id),
                answered ? answer.Index : null,
                question.CorrectIndex,
                answered ? answer.TimeMs : null,
                player.Score,
                entry.Rank,
                player.LastRank is { } lastRank ? lastRank - entry.Rank : 0,
                ForPlayer(board, player.Id));
            player.LastRank = entry.Rank;
            player.LastResult = new QuestionResultEvent(index + 1, playerQuestion, result, IsLastQuestion);
            await ToPlayerAsync(player.Id, player.LastResult);
        }

        await NotifyHostAsync();
    }

    private Question Current => questions[index];
    private bool IsLastQuestion => index >= questions.Count - 1;
    private bool EveryoneAnswered => answers.Count > 0 && expected.All(answers.ContainsKey);
    private long Now() => time.GetUtcNow().ToUnixTimeMilliseconds();

    private static PlayerQuestion ToPlayerQuestion(Question q) => new(q.Id, q.Text, q.Options);

    private QuestionStartedEvent QuestionStarted() =>
        new(index + 1, ToPlayerQuestion(Current), secondsPerQuestion, phaseEndsAt, expected.Count);

    // Ties broken by nickname so the order is stable.
    private List<LeaderboardEntry> BuildLeaderboard() =>
        players.Values
            .OrderByDescending(p => p.Score)
            .ThenBy(p => p.Nickname, StringComparer.OrdinalIgnoreCase)
            .Select((p, i) => new LeaderboardEntry(p.Id, p.Nickname, p.Score, i + 1, IsYou: false))
            .ToList();

    private static List<LeaderboardEntry> ForPlayer(List<LeaderboardEntry> board, int playerId) =>
        board.Select(e => e.PlayerId == playerId ? e with { IsYou = true } : e).ToList();

    private HostGame BuildHostView()
    {
        var question = Current;
        var counts = new int[question.Options.Count];
        foreach (var answer in answers.Values) counts[answer.Index]++;
        return new HostGame(
            phase,
            index + 1,
            questions.Count,
            new HostQuestion(question.Text, question.Options, question.CorrectIndex),
            secondsPerQuestion,
            phase == LiveGamePhase.Closed ? 0 : phaseEndsAt,
            answers.Count,
            expected.Count,
            counts,
            IsLastQuestion,
            scoreboardShown,
            BuildLeaderboard());
    }

    private async Task NotifyHostAsync()
    {
        if (!finished) hostView = BuildHostView();
        using var scope = scopes.CreateScope();
        await scope.ServiceProvider.GetRequiredService<SessionNotifier>().SessionChangedAsync(Code);
    }

    private Task ToRoomAsync(ServerEvent e) =>
        hub.Clients.Group(GameHub.GroupName(Code)).SendAsync(GameHub.EventMethod, e);

    private Task ToPlayerAsync(int playerId, ServerEvent e) =>
        hub.Clients.Group(GameHub.PlayerGroupName(Code, playerId)).SendAsync(GameHub.EventMethod, e);

    private async Task SaveCurrentQuestionAsync(int questionNumber)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<QuizRoomDbContext>();
        await db.Rooms.Where(r => r.Code == Code)
            .ExecuteUpdateAsync(s => s.SetProperty(r => r.CurrentQuestion, questionNumber));
    }

    // A failed write is only logged: players shouldn't lose their game over a stats row.
    private async Task SaveAnswersAsync(Dictionary<int, int> pointsEarned)
    {
        try
        {
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<QuizRoomDbContext>();
            var number = index + 1;
            var closedAt = time.GetUtcNow().UtcDateTime;
            await db.RoomQuestions.Where(q => q.RoomCode == Code && q.Number == number)
                .ExecuteUpdateAsync(s => s.SetProperty(q => q.ClosedAt, closedAt));
            db.PlayerAnswers.AddRange(answers.Select(a => new PlayerAnswerEntity
            {
                RoomCode = Code,
                PlayerId = a.Key,
                QuestionNumber = index + 1,
                ChosenIndex = a.Value.Index,
                ResponseTimeMs = a.Value.TimeMs,
                PointsEarned = pointsEarned.GetValueOrDefault(a.Key),
            }));
            await db.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Couldn't save the answers to question {Number} in room {Code}", index + 1, Code);
        }
    }

    private async Task SaveFinalScoresAsync(List<LeaderboardEntry> board)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<QuizRoomDbContext>();
        var room = await db.Rooms.Include(r => r.Players).FirstAsync(r => r.Code == Code);
        foreach (var player in room.Players)
            player.FinalScore = board.FirstOrDefault(e => e.PlayerId == player.Id)?.Score ?? 0;
        room.Status = RoomStatus.Finished;
        room.FinishedAt = time.GetUtcNow().UtcDateTime;
        room.CurrentQuestion = null;
        await db.SaveChangesAsync();
    }

    // Version guard: a stale timer must not act on a later phase.
    private void Schedule(TimeSpan delay, Func<Task> action)
    {
        var scheduledIn = version;
        _ = Task.Run(async () =>
        {
            await Task.Delay(delay, time);
            await gate.WaitAsync();
            try
            {
                if (!finished && version == scheduledIn) await action();
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Game {Code}: a timed step failed", Code);
            }
            finally
            {
                gate.Release();
            }
        });
    }

    private async Task Locked(Func<Task> work)
    {
        await gate.WaitAsync();
        try { await work(); }
        finally { gate.Release(); }
    }

    private async Task<T> Locked<T>(Func<Task<T>> work)
    {
        await gate.WaitAsync();
        try { return await work(); }
        finally { gate.Release(); }
    }
}
