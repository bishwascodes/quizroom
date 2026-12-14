using Backend.Models;
using Backend.Tests.Infrastructure;

namespace Backend.Tests.Api;

public class RoomResultsTests : AppTest
{
    [Fact]
    public async Task A_finished_room_shows_its_final_standings_to_anyone()
    {
        var room = await App.NewClient().GetAsync<Room>("/api/rooms/DONE99"); // seeded finished game

        Assert.Equal(RoomStatus.Finished, room.Status);
        Assert.NotNull(room.FinalStandings);
        Assert.Equal(room.Players.Count, room.FinalStandings.Count);
        Assert.Equal(Enumerable.Range(1, room.FinalStandings.Count), room.FinalStandings.Select(e => e.Rank));
        Assert.True(room.FinalStandings.Zip(room.FinalStandings.Skip(1)).All(p => p.First.Score >= p.Second.Score),
            "standings are best first");
    }

    [Fact]
    public async Task The_host_and_the_players_see_the_same_ranking()
    {
        var host = await App.SignInAsDemoHostAsync();
        var hostView = await host.GetAsync<HostSession>("/api/host/sessions/DONE99");
        var publicView = await App.NewClient().GetAsync<Room>("/api/rooms/DONE99");
        Assert.Equal(hostView.FinalStandings, publicView.FinalStandings);
    }

    [Theory]
    [InlineData("QZ4K7P")] // lobby
    [InlineData("STRT42")] // in progress
    public async Task Rooms_that_are_not_finished_show_no_standings(string code)
    {
        var room = await App.NewClient().GetAsync<Room>($"/api/rooms/{code}");
        Assert.Null(room.FinalStandings);
    }
}
