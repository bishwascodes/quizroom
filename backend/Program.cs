using System.Text.Json;
using System.Text.Json.Serialization;
using Backend.Data;
using Backend.Endpoints;
using Backend.Hubs;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

const string FrontendCorsPolicy = "Frontend";

// JSON must match the frontend's TypeScript types: camelCase properties and
// kebab-case enum strings ("in-progress", "no-answer"). Used by REST and SignalR.
static void ConfigureJson(JsonSerializerOptions options)
{
    options.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower, allowIntegerValues: false));
}

builder.Services.ConfigureHttpJsonOptions(options => ConfigureJson(options.SerializerOptions));
builder.Services.AddSignalR().AddJsonProtocol(options => ConfigureJson(options.PayloadSerializerOptions));
builder.Services.AddOpenApi();

// SQLite database file (path in appsettings.json → ConnectionStrings:QuizRoom).
builder.Services.AddDbContext<QuizRoomDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("QuizRoom")));
builder.Services.AddScoped<RoomStore>();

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
    // Create the database / apply new migrations, then add the starting rooms if it's empty.
    var db = scope.ServiceProvider.GetRequiredService<QuizRoomDbContext>();
    await db.Database.MigrateAsync();
    await SeedData.EnsureSeededAsync(db);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi(); // /openapi/v1.json

    // Swagger page at /swagger, showing the document generated above.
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

app.MapRoomEndpoints();
app.MapHub<GameHub>("/hubs/game");

await app.RunAsync();
