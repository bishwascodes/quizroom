using Backend.Data;
using Backend.Game;
using Backend.Hubs;
using Backend.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class HostSessionReader(QuizRoomDbContext db, GameEngine engine)
{
    // With hostId, another host's session reads as null.
    public async Task<HostSession?> ReadAsync(string code, int? hostId = null)
    {
        var normalized = code.Trim().ToUpperInvariant();
        var session = await db.Rooms
            .AsNoTracking()
            .Where(r => r.Code == normalized && (hostId == null || r.Quiz.HostId == hostId))
            .Select(r => new HostSession(
                r.Code,
                r.QuizId,
                r.Quiz.Title,
                r.Quiz.Questions.Count,
                r.Quiz.SecondsPerQuestion,
                r.Quiz.Pacing,
                r.Quiz.IsRandomized,
                r.Status,
                r.CurrentQuestion,
                r.Players.OrderBy(p => p.Id).Select(p => new Player(p.Id, p.Nickname, p.ColorId)).ToList(),
                null,
                null,
                null))
            .FirstOrDefaultAsync();
        if (session is null) return null;

        var finished = session.Status == RoomStatus.Finished;
        return session with
        {
            Game = engine.GetHostView(session.Code),
            FinalStandings = finished ? await FinalStandings.ReadAsync(db, session.Code) : null,
            QuestionBreakdown = finished ? await QuestionBreakdownAsync(session.Code) : null,
        };
    }

    // Played questions only, since a game ended early stops partway.
    private async Task<List<QuestionSummary>?> QuestionBreakdownAsync(string code)
    {
        var questions = await db.RoomQuestions
            .AsNoTracking()
            .Where(q => q.RoomCode == code && q.ClosedAt != null)
            .OrderBy(q => q.Number)
            .ToListAsync();
        if (questions.Count == 0) return null;

        var answers = await db.PlayerAnswers
            .AsNoTracking()
            .Where(a => a.RoomCode == code)
            .Select(a => new { a.QuestionNumber, a.ChosenIndex, a.ResponseTimeMs })
            .ToListAsync();
        var byQuestion = answers.ToLookup(a => a.QuestionNumber);

        return questions.Select(q =>
        {
            var given = byQuestion[q.Number].ToList();
            var counts = new int[q.Options.Count];
            foreach (var a in given)
                if (a.ChosenIndex >= 0 && a.ChosenIndex < counts.Length) counts[a.ChosenIndex]++;
            return new QuestionSummary(
                q.Number,
                q.Text,
                q.Options,
                q.CorrectIndex,
                counts,
                given.Count,
                given.Count(a => a.ChosenIndex == q.CorrectIndex),
                given.Count == 0 ? null : (int)Math.Round(given.Average(a => a.ResponseTimeMs)));
        }).ToList();
    }
}

public class SessionNotifier(IHubContext<GameHub> hub, HostSessionReader reader)
{
    // Sends the whole session, so a screen can never drift out of step.
    public async Task SessionChangedAsync(string code)
    {
        var session = await reader.ReadAsync(code);
        if (session is null) return;
        await hub.Clients.Group(GameHub.HostGroupName(session.Code))
            .SendAsync(GameHub.SessionUpdatedMethod, session);
    }

    public Task SessionEndedAsync(string code) =>
        hub.Clients.Group(GameHub.HostGroupName(code)).SendAsync(GameHub.SessionEndedMethod, code.ToUpperInvariant());

    public async Task PlayerLeftAsync(string code, int playerId)
    {
        await hub.Clients.Group(GameHub.GroupName(code)).SendAsync(GameHub.EventMethod, new PlayerLeftEvent(playerId));
        await SessionChangedAsync(code);
    }

    public Task RoomClosedAsync(string code) =>
        hub.Clients.Group(GameHub.GroupName(code)).SendAsync(GameHub.EventMethod, new RoomClosedEvent());
}
