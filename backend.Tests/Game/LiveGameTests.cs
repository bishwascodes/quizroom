using System.Net;
using System.Text.Json;
using Backend.Models;
using Backend.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Game;

// 10 s questions and answer A is always correct, so a correct answer at 2 s scores 900.
public class LiveGameTests : AppTest
{
    private const int Correct = 0;
    private const int Wrong = 1;

    private HttpClient host = null!;
    private string code = "";

    private async Task<TestPlayer[]> StartGameAsync(int questions, params string[] nicknames)
    {
        host = await App.SignInAsDemoHostAsync();
        code = await host.OpenSessionAsync(await host.CreateQuizAsync(TestApi.NewQuiz(questions: questions)));
        var players = new TestPlayer[nicknames.Length];
        for (var i = 0; i < nicknames.Length; i++) players[i] = await TestPlayer.JoinAsync(App, code, nicknames[i]);

        Assert.Equal(HttpStatusCode.OK, (await host.PostJsonAsync($"/api/host/sessions/{code}/start")).StatusCode);
        return players;
    }

    private Task<HostSession> SessionAsync() => host.GetAsync<HostSession>($"/api/host/sessions/{code}");

    // one second at a time: timers start on background threads, so a big jump could miss one
    private async Task AdvanceUntilAsync(Func<HostGame?, bool> done, int maxSeconds = 15)
    {
        for (var second = 0; second <= maxSeconds; second++)
        {
            for (var check = 0; check < 8; check++)
            {
                if (done((await SessionAsync()).Game)) return;
                await Task.Delay(15);
            }
            App.Clock.Advance(TimeSpan.FromSeconds(1));
        }
        throw new TimeoutException("The game never got there.");
    }

    private async Task OpenQuestionAsync(int n, params TestPlayer[] players)
    {
        await AdvanceUntilAsync(g => g is { Phase: LiveGamePhase.Question } && g.QuestionNumber == n);
        foreach (var p in players) await p.WaitForAsync("question-started", n);
    }

    private async Task SetTimeIntoQuestionAsync(int ms)
    {
        var game = (await SessionAsync()).Game!;
        var openedAt = game.PhaseEndsAt - game.TimeLimitSeconds * 1000L;
        var step = openedAt + ms - App.Clock.GetUtcNow().ToUnixTimeMilliseconds();
        Assert.True(step >= 0, $"The clock is already {-step} ms past {ms} ms into the question.");
        App.Clock.Advance(TimeSpan.FromMilliseconds(step));
    }

    private static (string Outcome, int Points) ResultOf(JsonElement questionResult)
    {
        var result = questionResult.GetProperty("result");
        return (result.GetProperty("outcome").GetString()!, result.GetProperty("pointsEarned").GetInt32());
    }

    [Fact]
    public async Task Correct_answers_score_by_speed_and_wrong_answers_score_zero()
    {
        var players = await StartGameAsync(2, "Fast", "Wrong");
        await using var fast = players[0];
        await using var wrong = players[1];
        await OpenQuestionAsync(1, fast, wrong);

        await SetTimeIntoQuestionAsync(2_000);
        await fast.AnswerAsync(Correct);
        await wrong.AnswerAsync(Wrong);

        Assert.Equal(("correct", 900), ResultOf(await fast.WaitForAsync("question-result")));
        Assert.Equal(("incorrect", 0), ResultOf(await wrong.WaitForAsync("question-result")));

        var leaderboard = (await SessionAsync()).Game!.Leaderboard;
        Assert.Equal([("Fast", 900, 1), ("Wrong", 0, 2)], leaderboard.Select(e => (e.Nickname, e.Score, e.Rank)));
    }

    [Fact]
    public async Task A_question_closes_as_soon_as_everyone_has_answered()
    {
        var players = await StartGameAsync(2, "Ana", "Ben");
        await using var ana = players[0];
        await using var ben = players[1];
        await OpenQuestionAsync(1, ana, ben);

        await ana.AnswerAsync(Correct);
        await Task.Delay(200);
        Assert.Equal(LiveGamePhase.Question, (await SessionAsync()).Game!.Phase); // still waiting for Ben
        Assert.Empty(ana.Received("question-result"));

        await ben.AnswerAsync(Correct); // no clock movement: closes now, not after 10 s
        await ben.WaitForAsync("question-result");
        Assert.Equal(LiveGamePhase.Closed, (await SessionAsync()).Game!.Phase);
    }

    [Fact]
    public async Task When_time_runs_out_players_without_an_answer_get_no_answer()
    {
        var players = await StartGameAsync(2, "Ana", "Sleepy");
        await using var ana = players[0];
        await using var sleepy = players[1];
        await OpenQuestionAsync(1, ana, sleepy);
        await ana.AnswerAsync(Correct);

        await AdvanceUntilAsync(g => g is { Phase: LiveGamePhase.Closed });

        Assert.Equal(("no-answer", 0), ResultOf(await sleepy.WaitForAsync("question-result")));
        Assert.Equal("correct", ResultOf(await ana.WaitForAsync("question-result")).Outcome);
    }

    [Fact]
    public async Task The_first_answer_counts_and_cannot_be_changed()
    {
        var players = await StartGameAsync(2, "Ana", "Ben");
        await using var ana = players[0];
        await using var ben = players[1];
        await OpenQuestionAsync(1, ana, ben);

        await ana.AnswerAsync(Wrong);
        await ana.AnswerAsync(Correct); // ignored
        await ben.AnswerAsync(Correct);

        Assert.Equal(("incorrect", 0), ResultOf(await ana.WaitForAsync("question-result")));
    }

    [Fact]
    public async Task Next_question_is_refused_until_the_question_closes()
    {
        var players = await StartGameAsync(2, "Ana", "Ben");
        await using var ana = players[0];
        await using var ben = players[1];
        await OpenQuestionAsync(1, ana, ben);

        var tooSoon = await host.PostJsonAsync($"/api/host/sessions/{code}/next");
        Assert.Equal(HttpStatusCode.Conflict, tooSoon.StatusCode);
        Assert.Equal("Wait until the question closes.", (await tooSoon.ReadProblemAsync()).Title);

        await ana.AnswerAsync(Correct);
        await ben.AnswerAsync(Correct);
        await ana.WaitForAsync("question-result");

        Assert.Equal(HttpStatusCode.OK, (await host.PostJsonAsync($"/api/host/sessions/{code}/next")).StatusCode);
        await ana.WaitForAsync("get-ready", 2);
        Assert.Equal(2, (await SessionAsync()).Game!.QuestionNumber);
    }

    [Fact]
    public async Task The_scoreboard_is_shown_to_players_only_when_the_host_chooses()
    {
        var players = await StartGameAsync(2, "Ana");
        await using var ana = players[0];
        await OpenQuestionAsync(1, ana);

        var tooSoon = await host.PostJsonAsync($"/api/host/sessions/{code}/scoreboard");
        Assert.Equal(HttpStatusCode.Conflict, tooSoon.StatusCode);

        await ana.AnswerAsync(Correct);
        await ana.WaitForAsync("question-result");
        Assert.Empty(ana.Received("scoreboard"));

        Assert.Equal(HttpStatusCode.OK, (await host.PostJsonAsync($"/api/host/sessions/{code}/scoreboard")).StatusCode);
        var scoreboard = await ana.WaitForAsync("scoreboard");
        Assert.Equal("Ana", scoreboard.GetProperty("leaderboard")[0].GetProperty("nickname").GetString());
    }

    [Fact]
    public async Task Ending_early_does_not_score_the_open_question()
    {
        var players = await StartGameAsync(3, "Ana", "Ben");
        await using var ana = players[0];
        await using var ben = players[1];

        await OpenQuestionAsync(1, ana, ben);
        await SetTimeIntoQuestionAsync(2_000);
        await ana.AnswerAsync(Correct); // 900
        await ben.AnswerAsync(Wrong);
        await ana.WaitForAsync("question-result");
        await host.PostJsonAsync($"/api/host/sessions/{code}/next");

        await OpenQuestionAsync(2, ana, ben);
        await ana.AnswerAsync(Correct); // Ben hasn't answered, so question 2 is still open...
        Assert.Equal(HttpStatusCode.OK, (await host.PostJsonAsync($"/api/host/sessions/{code}/finish")).StatusCode);

        var gameOver = await ana.WaitForAsync("game-over");
        Assert.Equal(900, gameOver.GetProperty("standings")[0].GetProperty("score").GetInt32()); // ...and doesn't count
        Assert.Equal(1, gameOver.GetProperty("stats").GetProperty("questionCount").GetInt32());

        var session = await SessionAsync();
        Assert.Equal(RoomStatus.Finished, session.Status);
        Assert.Equal([1], session.QuestionBreakdown!.Select(q => q.Number)); // only question 1 was played
    }

    [Fact]
    public async Task Final_scores_and_every_answer_are_saved()
    {
        var players = await StartGameAsync(2, "Ana");
        await using var ana = players[0];

        await OpenQuestionAsync(1, ana);
        await SetTimeIntoQuestionAsync(2_000);
        await ana.AnswerAsync(Correct);
        await ana.WaitForAsync("question-result");
        await host.PostJsonAsync($"/api/host/sessions/{code}/next");

        await OpenQuestionAsync(2, ana);
        await SetTimeIntoQuestionAsync(5_000);
        await ana.AnswerAsync(Wrong);
        await ana.WaitForAsync("question-result", 2);
        Assert.Equal(HttpStatusCode.OK, (await host.PostJsonAsync($"/api/host/sessions/{code}/finish")).StatusCode);

        var answers = await App.WithDbAsync(db => db.PlayerAnswers.Where(a => a.RoomCode == code).OrderBy(a => a.QuestionNumber).ToListAsync());
        Assert.Equal(
            [(1, Correct, 2_000, 900), (2, Wrong, 5_000, 0)],
            answers.Select(a => (a.QuestionNumber, a.ChosenIndex, a.ResponseTimeMs, a.PointsEarned)));
        var finalScore = await App.WithDbAsync(db => db.Players.Where(p => p.RoomCode == code).Select(p => p.FinalScore).SingleAsync());
        Assert.Equal(900, finalScore);

        var session = await SessionAsync();
        var breakdown = session.QuestionBreakdown!;
        Assert.Equal([1, 0], breakdown.Select(q => q.CorrectCount));
        Assert.Equal([2_000, 5_000], breakdown.Select(q => q.AverageResponseMs));
        Assert.Equal([0, 1, 0, 0], breakdown[1].AnswerCounts);
        Assert.Equal(("Ana", 900), (session.FinalStandings![0].Nickname, session.FinalStandings[0].Score));

        var game = (await host.GetAsync<List<CompletedGame>>("/api/host/games")).Single(g => g.Code == code);
        Assert.Equal(("Ana", 900), (game.Winner!.Nickname, game.Winner.Score));
        Assert.Equal(900, (await App.NewClient().GetAsync<Room>($"/api/rooms/{code}")).FinalStandings![0].Score);
    }

    [Fact]
    public async Task Editing_the_quiz_afterwards_does_not_change_past_results()
    {
        var players = await StartGameAsync(1, "Ana");
        await using var ana = players[0];
        await OpenQuestionAsync(1, ana);
        await ana.AnswerAsync(Correct);
        await ana.WaitForAsync("question-result");
        await host.PostJsonAsync($"/api/host/sessions/{code}/finish");

        var quizId = (await SessionAsync()).QuizId;
        var rewritten = TestApi.NewQuiz() with { Questions = [new("A different question?", ["W", "X", "Y", "Z"], 3)] };
        Assert.Equal(HttpStatusCode.OK, (await host.PutJsonAsync($"/api/host/quizzes/{quizId}", rewritten)).StatusCode);

        var played = (await SessionAsync()).QuestionBreakdown!.Single();
        Assert.Equal(("Question 1?", Correct, 1), (played.Text, played.CorrectIndex, played.CorrectCount));
    }

    [Fact]
    public async Task A_player_who_disconnects_is_not_waited_for()
    {
        var players = await StartGameAsync(2, "Ana", "Quitter");
        await using var ana = players[0];
        var quitter = players[1];
        await OpenQuestionAsync(1, ana, quitter);

        await ana.AnswerAsync(Correct);
        await quitter.DisposeAsync(); // closes the tab mid-question

        await ana.WaitForAsync("question-result");
        Assert.Equal(LiveGamePhase.Closed, (await SessionAsync()).Game!.Phase);
    }
}
