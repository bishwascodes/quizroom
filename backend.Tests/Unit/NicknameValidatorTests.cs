using Backend.Services;

namespace Backend.Tests.Unit;

public class NicknameValidatorTests
{
    private static readonly string[] NoneTaken = [];

    [Theory]
    [InlineData("Kiwi")]
    [InlineData("Quiz_Wiz-99")]
    [InlineData("Two Words")]
    [InlineData("  Ab  ")] // trimmed to "Ab"
    [InlineData("SixteenCharsLong")] // exactly the maximum
    public void Accepts_valid_nicknames(string nickname) =>
        Assert.Equal(NicknameProblem.None, NicknameValidator.Check(nickname, NoneTaken));

    [Theory]
    [InlineData(null, NicknameProblem.Empty)]
    [InlineData("   ", NicknameProblem.Empty)]
    [InlineData("A", NicknameProblem.TooShort)]
    [InlineData("SeventeenCharsLng", NicknameProblem.TooLong)]
    [InlineData("<script>", NicknameProblem.InvalidChars)]
    [InlineData("Emoji\U0001F600", NicknameProblem.InvalidChars)]
    public void Rejects_invalid_nicknames(string? nickname, NicknameProblem expected) =>
        Assert.Equal(expected, NicknameValidator.Check(nickname, NoneTaken));

    [Fact]
    public void Taken_names_clash_ignoring_case() =>
        Assert.Equal(NicknameProblem.Taken, NicknameValidator.Check("kiwi", ["Mango", "KIWI"]));

    [Fact]
    public void Every_problem_has_a_message()
    {
        foreach (var problem in Enum.GetValues<NicknameProblem>().Where(p => p != NicknameProblem.None))
            Assert.False(string.IsNullOrWhiteSpace(NicknameValidator.Message(problem)), $"{problem} has no message");
    }
}
