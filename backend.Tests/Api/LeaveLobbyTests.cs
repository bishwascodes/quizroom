using System.Net;
using Backend.Models;
using Backend.Tests.Infrastructure;

namespace Backend.Tests.Api;

public class LeaveLobbyTests : AppTest
{
    private async Task<(HttpClient Host, string Code)> LobbyAsync()
    {
        var host = await App.SignInAsDemoHostAsync();
        return (host, await host.OpenSessionAsync(await host.CreateQuizAsync()));
    }

    [Fact]
    public async Task Leaving_removes_the_player_and_frees_the_nickname()
    {
        var (host, code) = await LobbyAsync();
        var leaver = await App.NewClient().JoinAsync(code, "Leaver");
        await App.NewClient().JoinAsync(code, "Stayer");

        var response = await App.NewClient().PostJsonAsync($"/api/rooms/{code}/players/leave", new { token = leaver.Token });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var session = await host.GetAsync<HostSession>($"/api/host/sessions/{code}");
        Assert.Equal(["Stayer"], session.Players.Select(p => p.Nickname));
        await App.NewClient().JoinAsync(code, "Leaver"); // the name is free again
    }

    [Fact]
    public async Task Other_players_are_told_who_left()
    {
        var (_, code) = await LobbyAsync();
        await using var watcher = await TestPlayer.JoinAsync(App, code, "Watcher");
        var leaver = await App.NewClient().JoinAsync(code, "Leaver");

        await App.NewClient().PostJsonAsync($"/api/rooms/{code}/players/leave", new { token = leaver.Token });

        var left = await watcher.WaitForAsync("player-left");
        Assert.Equal(leaver.Id, left.GetProperty("playerId").GetInt32());
    }

    [Theory]
    [InlineData("not-a-real-token")]
    [InlineData("")]
    public async Task A_wrong_token_cannot_remove_anyone(string token)
    {
        var (host, code) = await LobbyAsync();
        await App.NewClient().JoinAsync(code, "Kiwi");

        var response = await App.NewClient().PostJsonAsync($"/api/rooms/{code}/players/leave", new { token });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Single((await host.GetAsync<HostSession>($"/api/host/sessions/{code}")).Players);
    }

    [Fact]
    public async Task A_token_from_another_room_does_not_work_here()
    {
        var (_, code) = await LobbyAsync();
        var host = await App.SignInAsDemoHostAsync();
        var otherCode = await host.OpenSessionAsync(await host.CreateQuizAsync(TestApi.NewQuiz("Other")));
        var elsewhere = await App.NewClient().JoinAsync(otherCode, "Kiwi");
        await App.NewClient().JoinAsync(code, "Kiwi");

        var response = await App.NewClient().PostJsonAsync($"/api/rooms/{code}/players/leave", new { token = elsewhere.Token });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Players_cannot_leave_once_the_game_has_started()
    {
        var (host, code) = await LobbyAsync();
        var player = await App.NewClient().JoinAsync(code, "Kiwi");
        await host.PostJsonAsync($"/api/host/sessions/{code}/start");

        var response = await App.NewClient().PostJsonAsync($"/api/rooms/{code}/players/leave", new { token = player.Token });
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }
}
