using Backend.Models;

namespace Backend.Services;

public record QuizProblem(string Field, string Message);

// The editor checks the same rules, but the browser can't be trusted.
// Title uniqueness needs the database, so QuizEditorEndpoints checks that one.
public static class QuizValidator
{
    public const int MaxTitleLength = 80;
    public const int MaxCategoryLength = 40;
    public const int MaxQuestions = 100;
    public const int MaxQuestionLength = 300;
    public const int MaxAnswerLength = 120;
    public const int AnswersPerQuestion = 4;
    public static readonly int[] AllowedSeconds = [10, 20, 30, 60];

    public static QuizProblem? Check(SaveQuizRequest request)
    {
        var title = request.Title?.Trim() ?? "";
        if (title.Length == 0) return new("title", "Give your quiz a name.");
        if (title.Length > MaxTitleLength) return new("title", $"Quiz names can be at most {MaxTitleLength} characters.");

        var category = request.Category?.Trim() ?? "";
        if (category.Length == 0) return new("quiz", "Pick a topic.");
        if (category.Length > MaxCategoryLength) return new("quiz", $"Topics can be at most {MaxCategoryLength} characters.");

        if (!AllowedSeconds.Contains(request.SecondsPerQuestion))
            return new("quiz", "Time per question must be 10, 20, 30 or 60 seconds.");
        if (!Enum.IsDefined(request.Pacing)) return new("quiz", "Pick Timed or Host advances.");

        var questions = request.Questions ?? [];
        if (questions.Count == 0) return new("quiz", "Add at least one question.");
        if (questions.Count > MaxQuestions) return new("quiz", $"A quiz can have at most {MaxQuestions} questions.");

        for (var i = 0; i < questions.Count; i++)
        {
            var q = questions[i];
            var label = $"Question {i + 1}";
            var text = q.Text?.Trim() ?? "";
            if (text.Length == 0) return new("quiz", $"{label} has no text.");
            if (text.Length > MaxQuestionLength) return new("quiz", $"{label} is longer than {MaxQuestionLength} characters.");

            var options = q.Options ?? [];
            if (options.Count != AnswersPerQuestion) return new("quiz", $"{label} needs exactly {AnswersPerQuestion} answers.");
            if (options.Any(o => string.IsNullOrWhiteSpace(o))) return new("quiz", $"{label} has an empty answer.");
            if (options.Any(o => o.Trim().Length > MaxAnswerLength))
                return new("quiz", $"{label} has an answer longer than {MaxAnswerLength} characters.");
            if (q.CorrectIndex < 0 || q.CorrectIndex >= AnswersPerQuestion)
                return new("quiz", $"{label} needs exactly one correct answer.");
        }

        return null;
    }
}
