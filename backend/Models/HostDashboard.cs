namespace Backend.Models;

public record LiveSession(string Code, RoomStatus Status, int PlayerCount);

public record HostQuizSummary(
    int Id,
    string Title,
    string Category,
    int QuestionCount,
    int SecondsPerQuestion,
    QuizPacing Pacing,
    bool IsRandomized,
    DateTime CreatedAt,
    DateTime? LastPlayedAt, // null = never played
    LiveSession? LiveSession);

// Includes the answer: only ever sent to the quiz's own host.
public record QuizQuestionData(string Text, IReadOnlyList<string> Options, int CorrectIndex);

// LiveSession set = editing is locked.
public record QuizDetail(
    int Id,
    string Title,
    string Category,
    int SecondsPerQuestion,
    QuizPacing Pacing,
    bool IsRandomized,
    IReadOnlyList<QuizQuestionData> Questions,
    LiveSession? LiveSession);

public record SaveQuizRequest(
    string? Title,
    string? Category,
    int SecondsPerQuestion,
    QuizPacing Pacing,
    bool IsRandomized,
    IReadOnlyList<QuizQuestionData>? Questions);

public record GameWinner(string Nickname, int Score);

public record CompletedGame(
    string Code,
    int QuizId,
    string QuizTitle, // kept even if the quiz was deleted later
    DateTime FinishedAt,
    int PlayerCount,
    GameWinner? Winner);
