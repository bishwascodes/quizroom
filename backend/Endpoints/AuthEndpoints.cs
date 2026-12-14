using System.Security.Claims;
using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Backend.Endpoints;

public record LoginRequest(string? Email, string? Password, bool RememberMe);

public record RegisterRequest(string? DisplayName, string? Email, string? Password);

// The frontend checks the same limits, but the browser can't be trusted.
public static partial class AccountRules
{
    public const int MinNameLength = 2;
    public const int MaxNameLength = 40;
    public const int MaxEmailLength = 254;
    public const int MinPasswordLength = 8;
    public const int MaxPasswordLength = 128;

    [System.Text.RegularExpressions.GeneratedRegex(@"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
    private static partial System.Text.RegularExpressions.Regex EmailPattern();

    public static (string Field, string Message)? Check(string name, string email, string password)
    {
        if (name.Length < MinNameLength) return ("displayName", $"Enter a name of at least {MinNameLength} characters.");
        if (name.Length > MaxNameLength) return ("displayName", $"Names can be at most {MaxNameLength} characters.");
        if (email.Length == 0) return ("email", "Enter your email address.");
        if (email.Length > MaxEmailLength || !EmailPattern().IsMatch(email))
            return ("email", "Enter a valid email address, like host@example.com.");
        if (password.Length < MinPasswordLength)
            return ("password", $"Use a password of at least {MinPasswordLength} characters.");
        if (password.Length > MaxPasswordLength)
            return ("password", $"Passwords can be at most {MaxPasswordLength} characters.");
        return null;
    }
}

public static class AuthEndpoints
{
    // Same message for both failures so we don't leak which emails exist.
    private const string LoginFailed = "Email or password is incorrect. Try again.";

    private static readonly PasswordHasher<HostEntity> Hasher = new();

    // Verified when the email is unknown, so both failures take about as long.
    private static readonly string DummyHash =
        Hasher.HashPassword(new HostEntity { Email = "", DisplayName = "" }, "not-a-real-password");

    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var auth = app.MapGroup("/api/auth").WithTags("Auth");

        auth.MapPost("/login", async (LoginRequest request, QuizRoomDbContext db, HttpContext http) =>
            {
                var email = request.Email?.Trim() ?? "";
                var password = request.Password ?? "";
                if (email.Length == 0 || password.Length == 0)
                    return Results.Problem(statusCode: StatusCodes.Status400BadRequest, title: "Enter your email and password.");

                // NOCASE collation, so this ignores case.
                var host = await db.Hosts.FirstOrDefaultAsync(h => h.Email == email);
                if (host is null)
                {
                    Hasher.VerifyHashedPassword(new HostEntity { Email = "", DisplayName = "" }, DummyHash, password);
                    return Results.Problem(statusCode: StatusCodes.Status401Unauthorized, title: LoginFailed);
                }

                var check = Hasher.VerifyHashedPassword(host, host.PasswordHash, password);
                if (check == PasswordVerificationResult.Failed)
                    return Results.Problem(statusCode: StatusCodes.Status401Unauthorized, title: LoginFailed);

                if (check == PasswordVerificationResult.SuccessRehashNeeded)
                {
                    host.PasswordHash = Hasher.HashPassword(host, password);
                    await db.SaveChangesAsync();
                }

                var account = host.ToModel();
                await http.SignInAsync(
                    CookieAuthenticationDefaults.AuthenticationScheme,
                    ToPrincipal(account),
                    new AuthenticationProperties { IsPersistent = request.RememberMe });

                return Results.Ok(account);
            })
            .WithName("Login")
            .Produces<HostAccount>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        auth.MapPost("/register", async (RegisterRequest request, QuizRoomDbContext db, HttpContext http) =>
            {
                var name = request.DisplayName?.Trim() ?? "";
                var email = request.Email?.Trim() ?? "";
                var password = request.Password ?? "";
                if (AccountRules.Check(name, email, password) is { } problem)
                    return FieldProblem(StatusCodes.Status400BadRequest, problem.Field, problem.Message);

                if (await db.Hosts.AnyAsync(h => h.Email == email))
                    return FieldProblem(StatusCodes.Status409Conflict, "email", EmailTaken);

                var host = new HostEntity { Email = email, DisplayName = name };
                host.PasswordHash = Hasher.HashPassword(host, password);
                db.Hosts.Add(host);
                try
                {
                    await db.SaveChangesAsync();
                }
                catch (DbUpdateException)
                {
                    // Lost a race with another sign-up for the same email.
                    return FieldProblem(StatusCodes.Status409Conflict, "email", EmailTaken);
                }

                var account = host.ToModel();
                await http.SignInAsync(
                    CookieAuthenticationDefaults.AuthenticationScheme,
                    ToPrincipal(account),
                    new AuthenticationProperties { IsPersistent = false });
                return Results.Created("/api/auth/me", account);
            })
            .WithName("Register")
            .Produces<HostAccount>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict);

        auth.MapPost("/logout", async (HttpContext http) =>
            {
                await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
                return Results.NoContent();
            })
            .WithName("Logout")
            .Produces(StatusCodes.Status204NoContent);

        auth.MapGet("/me", async (ClaimsPrincipal user, QuizRoomDbContext db) =>
            {
                // Read the account again so a deleted host stops counting as signed in.
                var id = user.GetHostId();
                var host = await db.Hosts.AsNoTracking().FirstOrDefaultAsync(h => h.Id == id);
                return host is null ? Results.Unauthorized() : Results.Ok(host.ToModel());
            })
            .RequireAuthorization()
            .WithName("CurrentHost")
            .Produces<HostAccount>()
            .Produces(StatusCodes.Status401Unauthorized);
    }

    private const string EmailTaken = "An account with this email already exists. Log in instead.";

    // "field" tells the form which input to show the message under.
    private static IResult FieldProblem(int status, string field, string message) =>
        Results.Problem(statusCode: status, title: message, extensions: new Dictionary<string, object?> { ["field"] = field });

    private static ClaimsPrincipal ToPrincipal(HostAccount account) =>
        new(new ClaimsIdentity(
            [
                new Claim(ClaimTypes.NameIdentifier, account.Id.ToString()),
                new Claim(ClaimTypes.Email, account.Email),
                new Claim(ClaimTypes.Name, account.DisplayName),
            ],
            CookieAuthenticationDefaults.AuthenticationScheme));
}
