using System.Net;
using Backend.Models;
using Backend.Tests.Infrastructure;

namespace Backend.Tests.Api;

// another admin's quiz or session must look exactly like one that doesn't exist (404)
public class OwnershipTests : AppTest
{
    private async Task<(HttpClient Demo, HttpClient Other, int DemoQuizId)> TwoHostsAsync()
    {
        var demo = await App.SignInAsDemoHostAsync();
        var other = await App.SignInAsNewHostAsync();
        var demoQuizId = (await demo.GetAsync<List<HostQuizSummary>>("/api/host/quizzes"))
            .First(q => q.LiveSession is null).Id;
        return (demo, other, demoQuizId);
    }

    [Fact]
    public async Task A_new_admin_sees_none_of_the_demo_admins_quizzes_or_games()
    {
        var (_, other, _) = await TwoHostsAsync();
        Assert.Empty(await other.GetAsync<List<HostQuizSummary>>("/api/host/quizzes"));
        Assert.Empty(await other.GetAsync<List<CompletedGame>>("/api/host/games"));
    }

    [Fact]
    public async Task Another_admins_quiz_cannot_be_read_edited_deleted_or_hosted()
    {
        var (demo, other, id) = await TwoHostsAsync();

        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/host/quizzes/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.PutJsonAsync($"/api/host/quizzes/{id}", TestApi.NewQuiz("Hijacked"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.DeleteAsync($"/api/host/quizzes/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostJsonAsync($"/api/host/quizzes/{id}/sessions")).StatusCode);

        var quiz = await demo.GetAsync<QuizDetail>($"/api/host/quizzes/{id}");
        Assert.NotEqual("Hijacked", quiz.Title);
    }

    [Theory]
    [InlineData("", "GET")]
    [InlineData("/start", "POST")]
    [InlineData("/next", "POST")]
    [InlineData("/finish", "POST")]
    [InlineData("/end", "POST")]
    public async Task Another_admins_session_cannot_be_seen_or_controlled(string action, string method)
    {
        var (_, other, _) = await TwoHostsAsync();
        var path = $"/api/host/sessions/QZ4K7P{action}"; // the demo admin's seeded lobby
        var response = method == "GET" ? await other.GetAsync(path) : await other.PostJsonAsync(path);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Admins_can_use_the_same_quiz_name_as_each_other()
    {
        var (demo, other, id) = await TwoHostsAsync();
        var demoTitle = (await demo.GetAsync<QuizDetail>($"/api/host/quizzes/{id}")).Title;
        await other.CreateQuizAsync(TestApi.NewQuiz(demoTitle)); // only unique per admin
    }
}
