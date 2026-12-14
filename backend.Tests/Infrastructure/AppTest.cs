namespace Backend.Tests.Infrastructure;

// xUnit makes a new instance per test, so each test gets a fresh app and seeded database.
public abstract class AppTest : IAsyncLifetime
{
    protected QuizRoomApp App { get; } = new();

    public Task InitializeAsync()
    {
        _ = App.Server; // start the app now (runs the migrations and seed data)
        return Task.CompletedTask;
    }

    public async Task DisposeAsync() => await App.DisposeAsync();
}
