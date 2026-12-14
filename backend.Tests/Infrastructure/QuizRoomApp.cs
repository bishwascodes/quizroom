using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Time.Testing;

namespace Backend.Tests.Infrastructure;

// own temp SQLite file per app, so tests never share data or touch the real quizroom.db
public sealed class QuizRoomApp : WebApplicationFactory<Program>
{
    public const string DemoEmail = SeedData.DemoHostEmail;
    public const string DemoPassword = SeedData.DemoHostPassword;

    private readonly string databasePath =
        Path.Combine(Path.GetTempPath(), $"quizroom-test-{Guid.NewGuid():N}.db");

    // game timers only fire when a test calls Clock.Advance(...)
    public FakeTimeProvider Clock { get; } = new(DateTimeOffset.UtcNow);

    public static readonly JsonSerializerOptions Json = CreateJsonOptions();

    public static JsonSerializerOptions CreateJsonOptions()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower, allowIntegerValues: false));
        return options;
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:QuizRoom", $"Data Source={databasePath}");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(Clock);
        });
    }

    // own cookie jar, so each client can be signed in as someone else
    public HttpClient NewClient() => CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });

    public async Task<HttpClient> SignInAsDemoHostAsync()
    {
        var client = NewClient();
        var response = await client.PostAsJsonAsync("/api/auth/login",
            new { email = DemoEmail, password = DemoPassword, rememberMe = false }, Json);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return client;
    }

    public async Task<HttpClient> SignInAsNewHostAsync(string name = "Second Host")
    {
        var client = NewClient();
        var response = await client.PostAsJsonAsync("/api/auth/register",
            new { displayName = name, email = $"{Guid.NewGuid():N}@example.com", password = "password123" }, Json);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return client;
    }

    public async Task<T> WithDbAsync<T>(Func<QuizRoomDbContext, Task<T>> query)
    {
        using var scope = Services.CreateScope();
        return await query(scope.ServiceProvider.GetRequiredService<QuizRoomDbContext>());
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        // SQLite keeps pooled connections open; release them so the file can be deleted
        SqliteConnection.ClearAllPools();
        foreach (var suffix in new[] { "", "-shm", "-wal" })
        {
            try { File.Delete(databasePath + suffix); } catch (IOException) { /* best effort */ }
        }
    }
}

public static class TestApi
{
    public static Task<HttpResponseMessage> PostJsonAsync(this HttpClient client, string path, object? body = null) =>
        client.PostAsJsonAsync(path, body ?? new { }, QuizRoomApp.Json);

    public static Task<HttpResponseMessage> PutJsonAsync(this HttpClient client, string path, object body) =>
        client.PutAsJsonAsync(path, body, QuizRoomApp.Json);

    public static async Task<T> ReadAsync<T>(this HttpResponseMessage response)
    {
        var value = await response.Content.ReadFromJsonAsync<T>(QuizRoomApp.Json);
        return value ?? throw new InvalidOperationException("Empty response body");
    }

    public static async Task<T> GetAsync<T>(this HttpClient client, string path)
    {
        var response = await client.GetAsync(path);
        Assert.True(response.IsSuccessStatusCode, $"GET {path} -> {(int)response.StatusCode}");
        return await response.ReadAsync<T>();
    }

    public static async Task<(string? Title, string? Field)> ReadProblemAsync(this HttpResponseMessage response)
    {
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        string? Read(string name) => json.TryGetProperty(name, out var value) ? value.GetString() : null;
        return (Read("title"), Read("field"));
    }

    public static SaveQuizRequest NewQuiz(string title = "Test Quiz", int questions = 2) => new(
        title,
        "Testing",
        SecondsPerQuestion: 10,
        QuizPacing.Timed,
        IsRandomized: false,
        Enumerable.Range(1, questions)
            .Select(i => new QuizQuestionData($"Question {i}?", ["A", "B", "C", "D"], CorrectIndex: 0))
            .ToList());

    public static async Task<int> CreateQuizAsync(this HttpClient host, SaveQuizRequest? quiz = null)
    {
        var response = await host.PostJsonAsync("/api/host/quizzes", quiz ?? NewQuiz());
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.ReadAsync<QuizDetail>()).Id;
    }

    public static async Task<string> OpenSessionAsync(this HttpClient host, int quizId)
    {
        var response = await host.PostJsonAsync($"/api/host/quizzes/{quizId}/sessions");
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.ReadAsync<HostSession>()).Code;
    }

    public static async Task<Endpoints.JoinedPlayer> JoinAsync(this HttpClient client, string code, string nickname)
    {
        var response = await client.PostJsonAsync($"/api/rooms/{code}/players", new { nickname, colorId = "red" });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.ReadAsync<Endpoints.JoinedPlayer>();
    }
}
