using System.Text.RegularExpressions;

namespace Backend.Services;

public enum NicknameProblem
{
    None,
    Empty,
    InvalidChars,
    TooShort,
    TooLong,
    Taken,
}

// The frontend checks the same rules, but the browser can't be trusted.
public static partial class NicknameValidator
{
    public const int MinLength = 2;
    public const int MaxLength = 16;

    [GeneratedRegex("^[A-Za-z0-9 _-]+$")]
    private static partial Regex AllowedChars();

    public static NicknameProblem Check(string? nickname, IEnumerable<string> takenNames)
    {
        var name = nickname?.Trim() ?? "";

        if (name.Length == 0) return NicknameProblem.Empty;
        if (!AllowedChars().IsMatch(name)) return NicknameProblem.InvalidChars;
        if (name.Length < MinLength) return NicknameProblem.TooShort;
        if (name.Length > MaxLength) return NicknameProblem.TooLong;
        if (takenNames.Any(taken => string.Equals(taken, name, StringComparison.OrdinalIgnoreCase)))
            return NicknameProblem.Taken;

        return NicknameProblem.None;
    }

    public static string Message(NicknameProblem problem) => problem switch
    {
        NicknameProblem.Empty => "Pick a nickname.",
        NicknameProblem.InvalidChars => "Use only letters, numbers, spaces, - and _.",
        NicknameProblem.TooShort => $"Nickname must be at least {MinLength} characters.",
        NicknameProblem.TooLong => $"Nickname must be at most {MaxLength} characters.",
        NicknameProblem.Taken => "That nickname is already taken in this room.",
        _ => "",
    };
}
