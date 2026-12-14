using System.Net;
using Backend.Models;
using Backend.Tests.Infrastructure;

namespace Backend.Tests.Api;

public class SessionTests : AppTest
{
    [Fact]
    public async Task Hosting_opens_a_lobby_with_a_readable_six_character_code()
    {
        var host = await App.SignInAsDemoHostAsync();
        var code = await host.OpenSessionAsync(await host.CreateQuizAsync());

        Assert.Matches("^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$", code); // no 0/O or 1/I/L
        var room = await App.NewClient().GetAsync<Room>($"/api/rooms/{code}");
        Assert.Equal(RoomStatus.Lobby, room.Status);
    }

    [Fact]
    public async Task Room_codes_are_unique()
    {
        var host = await App.SignInAsDemoHostAsync();
        var codes = new HashSet<string>();
        for (var i = 0; i < 15; i++)
            Assert.True(codes.Add(await host.OpenSessionAsync(await host.CreateQuizAsync(TestApi.NewQuiz($"Quiz {i}")))));
    }

    [Fact]
    public async Task A_quiz_can_only_have_one_live_session()
    {
        var host = await App.SignInAsDemoHostAsync();
        var id = await host.CreateQuizAsync();
        await host.OpenSessionAsync(id);
        Assert.Equal(HttpStatusCode.Conflict, (await host.PostJsonAsync($"/api/host/quizzes/{id}/sessions")).StatusCode);
    }

    [Fact]
    public async Task Room_codes_work_in_any_case()
    {
        var host = await App.SignInAsDemoHostAsync();
        var code = await host.OpenSessionAsync(await host.CreateQuizAsync());
        Assert.Equal(code, (await App.NewClient().GetAsync<Room>($"/api/rooms/{code.ToLowerInvariant()}")).Code);
    }

    [Fact]
    public async Task An_unknown_code_is_not_found()
    {
        var player = App.NewClient();
        Assert.Equal(HttpStatusCode.NotFound, (await player.GetAsync("/api/rooms/NOPE99")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,
            (await player.PostJsonAsync("/api/rooms/NOPE99/players", new { nickname = "Kiwi", colorId = "red" })).StatusCode);
    }

    [Fact]
    public async Task Players_join_with_a_nickname_and_no_account()
    {
        var host = await App.SignInAsDemoHostAsync();
        var code = await host.OpenSessionAsync(await host.CreateQuizAsync());

        var joined = await App.NewClient().JoinAsync(code, "Kiwi");
        Assert.False(string.IsNullOrEmpty(joined.Token));

        var session = await host.GetAsync<HostSession>($"/api/host/sessions/{code}");
        Assert.Equal(["Kiwi"], session.Players.Select(p => p.Nickname));
    }

    [Theory]
    [InlineData("kiwi", HttpStatusCode.Conflict)] // taken, ignoring case
    [InlineData("K", HttpStatusCode.BadRequest)] // too short
    [InlineData("<b>hi</b>", HttpStatusCode.BadRequest)] // invalid characters
    public async Task Bad_or_taken_nicknames_are_refused(string nickname, HttpStatusCode expected)
    {
        var host = await App.SignInAsDemoHostAsync();
        var code = await host.OpenSessionAsync(await host.CreateQuizAsync());
        await App.NewClient().JoinAsync(code, "Kiwi");

        var response = await App.NewClient().PostJsonAsync($"/api/rooms/{code}/players", new { nickname, colorId = "blue" });
        Assert.Equal(expected, response.StatusCode);
    }

    [Fact]
    public async Task The_quiz_cannot_start_without_players()
    {
        var host = await App.SignInAsDemoHostAsync();
        var code = await host.OpenSessionAsync(await host.CreateQuizAsync());

        var response = await host.PostJsonAsync($"/api/host/sessions/{code}/start");
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("Wait for at least one player to join.", (await response.ReadProblemAsync()).Title);
    }

    [Fact]
    public async Task Nobody_can_join_once_the_game_has_started()
    {
        var host = await App.SignInAsDemoHostAsync();
        var code = await host.OpenSessionAsync(await host.CreateQuizAsync());
        await App.NewClient().JoinAsync(code, "Early");
        Assert.Equal(HttpStatusCode.OK, (await host.PostJsonAsync($"/api/host/sessions/{code}/start")).StatusCode);

        var late = await App.NewClient().PostJsonAsync($"/api/rooms/{code}/players", new { nickname = "Late", colorId = "red" });
        Assert.Equal(HttpStatusCode.Conflict, late.StatusCode);
        Assert.Equal("This game has already started.", (await late.ReadProblemAsync()).Title);
    }

    [Fact]
    public async Task Nobody_can_join_a_finished_game()
    {
        var late = await App.NewClient().PostJsonAsync("/api/rooms/DONE99/players", new { nickname = "Late", colorId = "red" });
        Assert.Equal(HttpStatusCode.Conflict, late.StatusCode);
        Assert.Equal("This game has finished.", (await late.ReadProblemAsync()).Title);
    }

    [Fact]
    public async Task Ending_a_lobby_that_never_started_deletes_it()
    {
        var host = await App.SignInAsDemoHostAsync();
        var id = await host.CreateQuizAsync();
        var code = await host.OpenSessionAsync(id);

        Assert.Equal(HttpStatusCode.NoContent, (await host.PostJsonAsync($"/api/host/sessions/{code}/end")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await App.NewClient().GetAsync($"/api/rooms/{code}")).StatusCode);
        await host.OpenSessionAsync(id); // the quiz can be hosted again
    }
}
