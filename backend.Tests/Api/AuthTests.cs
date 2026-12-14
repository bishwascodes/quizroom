using System.Net;
using Backend.Models;
using Backend.Tests.Infrastructure;

namespace Backend.Tests.Api;

public class AuthTests : AppTest
{
    [Fact]
    public async Task Signed_out_visitors_are_not_anyone()
    {
        var client = App.NewClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/host/quizzes")).StatusCode);
    }

    [Fact]
    public async Task Login_with_the_right_password_signs_in()
    {
        var client = await App.SignInAsDemoHostAsync();
        var me = await client.GetAsync<HostAccount>("/api/auth/me");
        Assert.Equal(QuizRoomApp.DemoEmail, me.Email);
    }

    [Fact]
    public async Task Login_ignores_email_case()
    {
        var response = await App.NewClient().PostJsonAsync("/api/auth/login",
            new { email = QuizRoomApp.DemoEmail.ToUpperInvariant(), password = QuizRoomApp.DemoPassword, rememberMe = false });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Theory]
    [InlineData(QuizRoomApp.DemoEmail, "wrong-password")]
    [InlineData("nobody@example.com", QuizRoomApp.DemoPassword)]
    public async Task Wrong_email_or_password_gets_the_same_message(string email, string password)
    {
        var response = await App.NewClient().PostJsonAsync("/api/auth/login", new { email, password, rememberMe = false });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        // same text either way so the form doesn't reveal which emails have accounts
        Assert.Equal("Email or password is incorrect. Try again.", (await response.ReadProblemAsync()).Title);
    }

    [Fact]
    public async Task Logout_signs_out()
    {
        var client = await App.SignInAsDemoHostAsync();
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostJsonAsync("/api/auth/logout")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task Register_creates_an_account_and_signs_in()
    {
        var client = App.NewClient();
        var response = await client.PostJsonAsync("/api/auth/register",
            new { displayName = "  New Host  ", email = " new@example.com ", password = "password123" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var me = await client.GetAsync<HostAccount>("/api/auth/me");
        Assert.Equal(("New Host", "new@example.com"), (me.DisplayName, me.Email)); // trimmed

        var login = await App.NewClient().PostJsonAsync("/api/auth/login",
            new { email = "new@example.com", password = "password123", rememberMe = false });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var hash = await App.WithDbAsync(db => Task.FromResult(db.Hosts.Single(h => h.Email == "new@example.com").PasswordHash));
        Assert.DoesNotContain("password123", hash);
    }

    [Fact]
    public async Task Register_refuses_an_email_that_already_has_an_account()
    {
        var response = await App.NewClient().PostJsonAsync("/api/auth/register",
            new { displayName = "Copycat", email = QuizRoomApp.DemoEmail.ToUpperInvariant(), password = "password123" });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("email", (await response.ReadProblemAsync()).Field);
    }

    [Theory]
    [InlineData("A", "a@example.com", "password123", "displayName")]
    [InlineData("Ana", "nope", "password123", "email")]
    [InlineData("Ana", "a@example.com", "short", "password")]
    public async Task Register_reports_which_field_is_wrong(string name, string email, string password, string field)
    {
        var response = await App.NewClient().PostJsonAsync("/api/auth/register", new { displayName = name, email, password });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(field, (await response.ReadProblemAsync()).Field);
    }
}
