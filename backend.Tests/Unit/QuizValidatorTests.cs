using Backend.Models;
using Backend.Services;
using Backend.Tests.Infrastructure;

namespace Backend.Tests.Unit;

public class QuizValidatorTests
{
    private static readonly SaveQuizRequest Valid = TestApi.NewQuiz();

    private static SaveQuizRequest WithQuestion(QuizQuestionData question) => Valid with { Questions = [question] };

    [Fact]
    public void A_valid_quiz_has_no_problem() => Assert.Null(QuizValidator.Check(Valid));

    [Theory]
    [InlineData(10)]
    [InlineData(20)]
    [InlineData(30)]
    [InlineData(60)]
    public void Allowed_time_limits_pass(int seconds) =>
        Assert.Null(QuizValidator.Check(Valid with { SecondsPerQuestion = seconds }));

    public static TheoryData<SaveQuizRequest, string, string> Invalid => new()
    {
        { Valid with { Title = "  " }, "title", "Give your quiz a name." },
        { Valid with { Title = new string('x', 81) }, "title", "at most 80" },
        { Valid with { Category = "" }, "quiz", "Pick a topic." },
        { Valid with { Category = new string('x', 41) }, "quiz", "at most 40" },
        { Valid with { SecondsPerQuestion = 15 }, "quiz", "10, 20, 30 or 60" },
        { Valid with { Pacing = (QuizPacing)42 }, "quiz", "Timed or Host advances" },
        { Valid with { Questions = [] }, "quiz", "at least one question" },
        { Valid with { Questions = null }, "quiz", "at least one question" },
        { TestApi.NewQuiz(questions: 101), "quiz", "at most 100 questions" },
        { WithQuestion(new("  ", ["A", "B", "C", "D"], 0)), "quiz", "Question 1 has no text." },
        { WithQuestion(new(new string('x', 301), ["A", "B", "C", "D"], 0)), "quiz", "longer than 300" },
        { WithQuestion(new("Q?", ["A", "B", "C"], 0)), "quiz", "exactly 4 answers" },
        { WithQuestion(new("Q?", ["A", "B", "C", "D", "E"], 0)), "quiz", "exactly 4 answers" },
        { WithQuestion(new("Q?", ["A", " ", "C", "D"], 0)), "quiz", "empty answer" },
        { WithQuestion(new("Q?", ["A", new string('x', 121), "C", "D"], 0)), "quiz", "longer than 120" },
        { WithQuestion(new("Q?", ["A", "B", "C", "D"], 4)), "quiz", "exactly one correct answer" },
        { WithQuestion(new("Q?", ["A", "B", "C", "D"], -1)), "quiz", "exactly one correct answer" },
    };

    [Theory]
    [MemberData(nameof(Invalid))]
    public void Reports_the_problem_and_where_to_show_it(SaveQuizRequest quiz, string field, string messagePart)
    {
        var problem = QuizValidator.Check(quiz);
        Assert.NotNull(problem);
        Assert.Equal(field, problem.Field);
        Assert.Contains(messagePart, problem.Message);
    }

    [Fact]
    public void Problems_name_the_question_number()
    {
        var quiz = Valid with { Questions = [.. Valid.Questions!, new("Third?", ["A", "", "C", "D"], 0)] };
        Assert.StartsWith("Question 3 ", QuizValidator.Check(quiz)!.Message);
    }
}
