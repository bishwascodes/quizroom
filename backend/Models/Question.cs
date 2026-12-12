namespace Backend.Models;

/// <summary>A question as stored on the server, including the answer. Never sent to players as-is.</summary>
public record Question(int Id, string Text, IReadOnlyList<string> Options, int CorrectIndex)
{
    /// <summary>The version a player's browser receives: the correct answer is left out.</summary>
    public PlayerQuestion ToPlayerQuestion() => new(Id, Text, Options);
}

/// <summary>Mirrors PlayerQuestion in frontend/src/types/question.ts.</summary>
public record PlayerQuestion(int Id, string Text, IReadOnlyList<string> Options);
