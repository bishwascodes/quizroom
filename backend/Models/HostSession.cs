namespace Backend.Models;

public record HostSession(
    string Code,
    int QuizId,
    string Title,
    int QuestionCount,
    int SecondsPerQuestion,
    QuizPacing Pacing,
    bool IsRandomized,
    RoomStatus Status,
    int? CurrentQuestion,
    IReadOnlyList<Player> Players,
    // Also null for an interrupted game (in progress in the database, but the server restarted).
    HostGame? Game = null,
    IReadOnlyList<LeaderboardEntry>? FinalStandings = null,
    // Null for games saved before answers were stored.
    IReadOnlyList<QuestionSummary>? QuestionBreakdown = null);

public record QuestionSummary(
    int Number,
    string Text,
    IReadOnlyList<string> Options,
    int CorrectIndex,
    IReadOnlyList<int> AnswerCounts, // per option, in option order
    int AnsweredCount,
    int CorrectCount,
    int? AverageResponseMs); // null when nobody answered

public enum LiveGamePhase
{
    GetReady,
    Question,
    Closed,
}

public record HostQuestion(string Text, IReadOnlyList<string> Options, int CorrectIndex);

public record HostGame(
    LiveGamePhase Phase,
    int QuestionNumber,
    int QuestionCount,
    HostQuestion Question,
    int TimeLimitSeconds,
    long PhaseEndsAt, // Unix ms; 0 once closed
    int AnsweredCount,
    int ExpectedCount, // connected when the question opened, plus anyone who answered since
    IReadOnlyList<int> AnswerCounts, // per option, in option order
    bool IsLastQuestion,
    bool ScoreboardShown,
    IReadOnlyList<LeaderboardEntry> Leaderboard);
