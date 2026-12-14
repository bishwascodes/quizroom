using System.Text.Json;
using System.Text.Json.Serialization;
using Backend.Data;
using Backend.Endpoints;
using Backend.Game;
using Backend.Hubs;
using Backend.Services;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

const string FrontendCorsPolicy = "Frontend";

// Must match the frontend types: camelCase, kebab-case enums. Shared by REST and SignalR.
static void ConfigureJson(JsonSerializerOptions options)
{
    options.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower, allowIntegerValues: false));
}

builder.Services.ConfigureHttpJsonOptions(options => ConfigureJson(options.SerializerOptions));
builder.Services.AddSignalR().AddJsonProtocol(options => ConfigureJson(options.PayloadSerializerOptions));
builder.Services.AddOpenApi();

builder.Services.AddDbContext<QuizRoomDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("QuizRoom")));
builder.Services.AddScoped<RoomStore>();
builder.Services.AddScoped<HostSessionReader>();
builder.Services.AddScoped<SessionNotifier>();

// Singletons: running games live in memory, shared across requests and connections.
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<PlayerPresence>();
builder.Services.AddSingleton<GameEngine>();

builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "quizroom.auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax; // not sent on other sites' POSTs
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        options.ExpireTimeSpan = TimeSpan.FromDays(14);
        options.SlidingExpiration = true;

        // An API: answer 401/403 instead of redirecting to a login page.
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddCors(options =>
{
    options.AddPolicy(FrontendCorsPolicy, policy => policy
        .WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [])
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials()); // SignalR needs credentials allowed
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<QuizRoomDbContext>();
    await db.Database.MigrateAsync();
    await SeedData.EnsureSeededAsync(db);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi(); // /openapi/v1.json

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "QuizRoom API v1");
        options.DocumentTitle = "QuizRoom API";
    });
}
else
{
    app.UseHttpsRedirection();
}

app.UseCors(FrontendCorsPolicy);
app.UseAuthentication();
app.UseAuthorization();

app.MapAuthEndpoints();
app.MapHostEndpoints();
app.MapQuizEditorEndpoints();
app.MapSessionEndpoints();
app.MapRoomEndpoints();
app.MapHub<GameHub>("/hubs/game");

await app.RunAsync();

// For WebApplicationFactory<Program> in backend.Tests.
public partial class Program;
