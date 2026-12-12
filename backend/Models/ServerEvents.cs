namespace Backend.Models;

// Mirrors frontend/src/types/game.ts.
//
// Every event is pushed to players through the SignalR client method "ServerEvent".
// Each record carries its own `type` string so the frontend's gameReducer can
// switch on it exactly as it does with MockGameServer today.
// Timestamps (startsAt / endsAt) are Unix milliseconds, like Date.now() in JS.

public enum ResultOutcome
{
    Correct,
    Incorrect,
    NoAnswer,
}

public record LeaderboardEntry(int PlayerId, string Nickname, int Score, int Rank, bool IsYou);

/// <summary>A player's personal result for one question, sent when the question ends.</summary>
public record QuestionResult(
    ResultOutcome Outcome,
    int PointsEarned,
    int? ChosenIndex,
    int CorrectIndex,
    int? ResponseTimeMs,
    int TotalScore,
    int Rank,
    int RankChange, // places moved since the last question: +1 = up one, -2 = down two

    IReadOnlyList<LeaderboardEntry> Leaderboard);

public abstract record ServerEvent
{
    public abstract string Type { get; }
}

public record PlayerJoinedEvent(Player Player) : ServerEvent
{
    public override string Type => "player-joined";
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

public record QuestionResultEvent(
    int QuestionNumber,
    PlayerQuestion Question,
    QuestionResult Result,
    bool IsLastQuestion) : ServerEvent
{
    public override string Type => "question-result";
}
