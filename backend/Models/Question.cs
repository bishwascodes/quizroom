namespace Backend.Models;

// Includes the answer: never send to players as-is.
public record Question(int Id, string Text, IReadOnlyList<string> Options, int CorrectIndex)
{
    public PlayerQuestion ToPlayerQuestion() => new(Id, Text, Options);
}

public record PlayerQuestion(int Id, string Text, IReadOnlyList<string> Options);
