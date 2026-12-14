using System.Security.Claims;
using Backend.Data;
using Backend.Models;
using Backend.Services;
using Microsoft.EntityFrameworkCore;

namespace Backend.Endpoints;

public static class QuizEditorEndpoints
{
    public static void MapQuizEditorEndpoints(this IEndpointRouteBuilder app)
    {
        var quizzes = app.MapGroup("/api/host/quizzes").WithTags("Host").RequireAuthorization();

        quizzes.MapGet("/{id:int}", async (int id, ClaimsPrincipal user, QuizRoomDbContext db) =>
                await LoadDetailAsync(db, user.GetHostId(), id) is { } quiz ? Results.Ok(quiz) : Results.NotFound())
            .WithName("GetQuiz")
            .Produces<QuizDetail>()
            .Produces(StatusCodes.Status404NotFound);

        quizzes.MapPost("/", async (SaveQuizRequest request, ClaimsPrincipal user, QuizRoomDbContext db) =>
            {
                var hostId = user.GetHostId();
                if (await CheckAsync(db, hostId, request, exceptQuizId: null) is { } problem) return problem;

                var quiz = new QuizEntity
                {
                    HostId = hostId,
                    Title = request.Title!.Trim(),
                    Category = request.Category!.Trim(),
                    MaxPoints = 1000,
                    CreatedAt = DateTime.UtcNow,
                };
                Apply(quiz, request);
                quiz.Questions = ToEntities(request.Questions!);
                db.Quizzes.Add(quiz);
                await db.SaveChangesAsync();

                var detail = await LoadDetailAsync(db, hostId, quiz.Id);
                return Results.Created($"/api/host/quizzes/{quiz.Id}", detail);
            })
            .WithName("CreateQuiz")
            .Produces<QuizDetail>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict);

        quizzes.MapPut("/{id:int}", async (int id, SaveQuizRequest request, ClaimsPrincipal user, QuizRoomDbContext db) =>
            {
                var hostId = user.GetHostId();
                var quiz = await db.Quizzes.FirstOrDefaultAsync(q => q.Id == id && q.HostId == hostId && q.DeletedAt == null);
                if (quiz is null) return Results.NotFound();

                // Players in a live game are answering these questions right now.
                if (await db.Rooms.AnyAsync(r => r.QuizId == id && r.Status != RoomStatus.Finished))
                    return Problem(StatusCodes.Status409Conflict, "quiz", "Editing is locked while a session is live.");

                if (await CheckAsync(db, hostId, request, exceptQuizId: id) is { } problem) return problem;

                await using var transaction = await db.Database.BeginTransactionAsync();
                // Delete old questions first: the new ones reuse the same keys.
                await db.Questions.Where(q => q.QuizId == id).ExecuteDeleteAsync();
                quiz.Title = request.Title!.Trim();
                quiz.Category = request.Category!.Trim();
                Apply(quiz, request);
                foreach (var question in ToEntities(request.Questions!))
                {
                    question.QuizId = id;
                    db.Questions.Add(question);
                }
                await db.SaveChangesAsync();
                await transaction.CommitAsync();

                return Results.Ok(await LoadDetailAsync(db, hostId, id));
            })
            .WithName("UpdateQuiz")
            .Produces<QuizDetail>()
            .Produces(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict);
    }

    private static void Apply(QuizEntity quiz, SaveQuizRequest request)
    {
        quiz.SecondsPerQuestion = request.SecondsPerQuestion;
        quiz.Pacing = request.Pacing;
        quiz.IsRandomized = request.IsRandomized;
    }

    private static List<QuestionEntity> ToEntities(IReadOnlyList<QuizQuestionData> questions) =>
        questions.Select((q, i) => new QuestionEntity
        {
            Id = i + 1,
            Text = q.Text.Trim(),
            Options = q.Options.Select(o => o.Trim()).ToList(),
            CorrectIndex = q.CorrectIndex,
        }).ToList();

    private static async Task<IResult?> CheckAsync(QuizRoomDbContext db, int hostId, SaveQuizRequest request, int? exceptQuizId)
    {
        if (QuizValidator.Check(request) is { } problem)
            return Problem(StatusCodes.Status400BadRequest, problem.Field, problem.Message);

        var title = request.Title!.Trim().ToLower();
        var taken = await db.Quizzes.AnyAsync(q =>
            q.HostId == hostId && q.DeletedAt == null && q.Id != exceptQuizId && q.Title.ToLower() == title);
        return taken
            ? Problem(StatusCodes.Status409Conflict, "title", $"You already have a quiz called \"{request.Title!.Trim()}\".")
            : null;
    }

    // "field" tells the editor which input to show the message under.
    private static IResult Problem(int status, string field, string message) =>
        Results.Problem(statusCode: status, title: message, extensions: new Dictionary<string, object?> { ["field"] = field });

    private static async Task<QuizDetail?> LoadDetailAsync(QuizRoomDbContext db, int hostId, int id)
    {
        var quiz = await db.Quizzes
            .AsNoTracking()
            .Where(q => q.Id == id && q.HostId == hostId && q.DeletedAt == null)
            .Select(q => new
            {
                q.Id,
                q.Title,
                q.Category,
                q.SecondsPerQuestion,
                q.Pacing,
                q.IsRandomized,
                Questions = q.Questions.OrderBy(x => x.Id).ToList(),
                Live = q.Rooms
                    .Where(r => r.Status != RoomStatus.Finished)
                    .OrderByDescending(r => r.CreatedAt)
                    .Select(r => new LiveSession(r.Code, r.Status, r.Players.Count))
                    .FirstOrDefault(),
            })
            .FirstOrDefaultAsync();
        if (quiz is null) return null;

        return new QuizDetail(
            quiz.Id,
            quiz.Title,
            quiz.Category,
            quiz.SecondsPerQuestion,
            quiz.Pacing,
            quiz.IsRandomized,
            quiz.Questions.Select(q => new QuizQuestionData(q.Text, q.Options, q.CorrectIndex)).ToList(),
            quiz.Live);
    }
}
