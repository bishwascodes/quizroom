namespace Backend.Models;

// Timestamps (startsAt / endsAt) are Unix ms, like Date.now() in JS.

public enum ResultOutcome
{
    Correct,
    Incorrect,
    NoAnswer,
}

public record LeaderboardEntry(int PlayerId, string Nickname, int Score, int Rank, bool IsYou);

public record QuestionResult(
    ResultOutcome Outcome,
    int PointsEarned,
    int? ChosenIndex,
    int CorrectIndex,
    int? ResponseTimeMs,
    int TotalScore,
    int Rank,
    int RankChange, // +1 = up one place, -2 = down two

    IReadOnlyList<LeaderboardEntry> Leaderboard);

public abstract record ServerEvent
{
    public abstract string Type { get; }
}

public record PlayerJoinedEvent(Player Player) : ServerEvent
{
    public override string Type => "player-joined";
}

public record PlayerLeftEvent(int PlayerId) : ServerEvent
{
    public override string Type => "player-left";
}

public record GetReadyEvent(int QuestionNumber, int Seconds, long StartsAt) : ServerEvent
{
    public override string Type => "get-ready";
}

public record QuestionStartedEvent(
    int QuestionNumber,
    PlayerQuestion Question,
    int TimeLimitSeconds,
    long EndsAt,
    int PlayerCount) : ServerEvent
{
    public override string Type => "question-started";
}

public record AnswerAcceptedEvent(int Index, int TimeMs) : ServerEvent
{
    public override string Type => "answer-accepted";
}

public record AnswerCountEvent(int Answered, int Total) : ServerEvent
{
    public override string Type => "answer-count";
}

public record GameStats(
    int Rank,
    int PlayerCount,
    int CorrectCount,
    int QuestionCount,
    double? AverageAnswerMs); // null if the player never answered

public record QuestionResultEvent(
    int QuestionNumber,
    PlayerQuestion Question,
    QuestionResult Result,
    bool IsLastQuestion) : ServerEvent
{
    public override string Type => "question-result";
}

public record ScoreboardEvent(
    int QuestionNumber,
    IReadOnlyList<LeaderboardEntry> Leaderboard,
    bool IsLastQuestion) : ServerEvent
{
    public override string Type => "scoreboard";
}

public record RoomClosedEvent : ServerEvent
{
    public override string Type => "room-closed";
}

public record GameOverEvent(IReadOnlyList<LeaderboardEntry> Standings, GameStats Stats) : ServerEvent
{
    public override string Type => "game-over";
}
