using System.Net;
using Backend.Models;
using Backend.Tests.Infrastructure;

namespace Backend.Tests.Api;

public class QuizManagementTests : AppTest
{
    [Fact]
    public async Task Create_saves_the_quiz_with_its_questions_in_order()
    {
        var host = await App.SignInAsDemoHostAsync();
        var request = TestApi.NewQuiz("  Space Facts  ", questions: 3) with { Category = "Science", SecondsPerQuestion = 30 };

        var id = await host.CreateQuizAsync(request);
        var quiz = await host.GetAsync<QuizDetail>($"/api/host/quizzes/{id}");

        Assert.Equal("Space Facts", quiz.Title); // trimmed
        Assert.Equal(("Science", 30), (quiz.Category, quiz.SecondsPerQuestion));
        Assert.Equal(["Question 1?", "Question 2?", "Question 3?"], quiz.Questions.Select(q => q.Text));
        Assert.Contains(await host.GetAsync<List<HostQuizSummary>>("/api/host/quizzes"), q => q.Id == id);
    }

    [Fact]
    public async Task Invalid_quizzes_are_refused_with_the_reason()
    {
        var host = await App.SignInAsDemoHostAsync();
        var response = await host.PostJsonAsync("/api/host/quizzes", TestApi.NewQuiz() with { Questions = [] });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Add at least one question.", (await response.ReadProblemAsync()).Title);
    }

    [Fact]
    public async Task Two_quizzes_of_one_admin_cannot_share_a_name_ignoring_case()
    {
        var host = await App.SignInAsDemoHostAsync();
        await host.CreateQuizAsync(TestApi.NewQuiz("Movie Night"));

        var response = await host.PostJsonAsync("/api/host/quizzes", TestApi.NewQuiz("movie NIGHT"));
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("title", (await response.ReadProblemAsync()).Field);
    }

    [Fact]
    public async Task Edit_replaces_the_settings_and_questions()
    {
        var host = await App.SignInAsDemoHostAsync();
        var id = await host.CreateQuizAsync(TestApi.NewQuiz("Before", questions: 3));

        var edited = TestApi.NewQuiz("After", questions: 1) with { IsRandomized = true, Pacing = QuizPacing.HostAdvances };
        var response = await host.PutJsonAsync($"/api/host/quizzes/{id}", edited);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var quiz = await host.GetAsync<QuizDetail>($"/api/host/quizzes/{id}");
        Assert.Equal(("After", true, QuizPacing.HostAdvances, 1), (quiz.Title, quiz.IsRandomized, quiz.Pacing, quiz.Questions.Count));
    }

    [Fact]
    public async Task Edit_may_keep_its_own_name()
    {
        var host = await App.SignInAsDemoHostAsync();
        var id = await host.CreateQuizAsync(TestApi.NewQuiz("Same Name"));
        var response = await host.PutJsonAsync($"/api/host/quizzes/{id}", TestApi.NewQuiz("Same Name", questions: 4));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task A_quiz_with_a_live_session_cannot_be_edited_or_deleted()
    {
        var host = await App.SignInAsDemoHostAsync();
        var id = await host.CreateQuizAsync();
        await host.OpenSessionAsync(id);

        var edit = await host.PutJsonAsync($"/api/host/quizzes/{id}", TestApi.NewQuiz("Changed"));
        Assert.Equal(HttpStatusCode.Conflict, edit.StatusCode);
        Assert.Equal("Editing is locked while a session is live.", (await edit.ReadProblemAsync()).Title);

        Assert.Equal(HttpStatusCode.Conflict, (await host.DeleteAsync($"/api/host/quizzes/{id}")).StatusCode);
    }

    [Fact]
    public async Task Delete_hides_the_quiz_but_keeps_its_past_games()
    {
        var host = await App.SignInAsDemoHostAsync();
        var gamesBefore = await host.GetAsync<List<CompletedGame>>("/api/host/games");
        var idle = (await host.GetAsync<List<HostQuizSummary>>("/api/host/quizzes")).Where(q => q.LiveSession is null);
        var played = gamesBefore.First(g => idle.Any(q => q.Id == g.QuizId)); // a seeded finished game
        Assert.Equal(HttpStatusCode.NoContent, (await host.DeleteAsync($"/api/host/quizzes/{played.QuizId}")).StatusCode);

        Assert.DoesNotContain(await host.GetAsync<List<HostQuizSummary>>("/api/host/quizzes"), q => q.Id == played.QuizId);
        Assert.Equal(HttpStatusCode.NotFound, (await host.GetAsync($"/api/host/quizzes/{played.QuizId}")).StatusCode);
        var gamesAfter = await host.GetAsync<List<CompletedGame>>("/api/host/games");
        Assert.Contains(gamesAfter, g => g.Code == played.Code && g.QuizTitle == played.QuizTitle);
    }

    [Fact]
    public async Task A_deleted_quizs_name_can_be_used_again()
    {
        var host = await App.SignInAsDemoHostAsync();
        var id = await host.CreateQuizAsync(TestApi.NewQuiz("Reusable"));
        await host.DeleteAsync($"/api/host/quizzes/{id}");
        await host.CreateQuizAsync(TestApi.NewQuiz("Reusable"));
    }
}
