using Backend.Models;

namespace Backend.Data;

// All DateTime values are UTC (QuizRoomDbContext marks them so on read).

public class HostEntity
{
    public int Id { get; set; }
    // Unique, ignoring case (see QuizRoomDbContext).
    public required string Email { get; set; }
    public required string DisplayName { get; set; }
    // PasswordHasher output (salted PBKDF2), never the password itself.
    public string PasswordHash { get; set; } = "";

    public List<QuizEntity> Quizzes { get; set; } = [];
}

public class QuizEntity
{
    public int Id { get; set; }
    public int HostId { get; set; }
    public HostEntity Host { get; set; } = null!;

    public required string Title { get; set; }
    public required string Category { get; set; }
    // With HostAdvances pacing the host may move on sooner.
    public int SecondsPerQuestion { get; set; }
    public int MaxPoints { get; set; }
    public bool IsRandomized { get; set; }
    public QuizPacing Pacing { get; set; }
    public DateTime CreatedAt { get; set; }
    // Soft delete: the row stays so past games keep their results.
    public DateTime? DeletedAt { get; set; }

    public List<QuestionEntity> Questions { get; set; } = [];
    public List<RoomEntity> Rooms { get; set; } = [];
}

// Id doubles as the question's order in the quiz: 1, 2, 3...
public class QuestionEntity
{
    public int QuizId { get; set; }
    public int Id { get; set; }
    public required string Text { get; set; }
    public List<string> Options { get; set; } = [];
    public int CorrectIndex { get; set; }
}

public class RoomEntity
{
    // Always upper-case, e.g. "QZ4K7P".
    public required string Code { get; set; }
    public int QuizId { get; set; }
    public QuizEntity Quiz { get; set; } = null!;

    public RoomStatus Status { get; set; }
    // 1-based while InProgress, null otherwise.
    public int? CurrentQuestion { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? FinishedAt { get; set; }

    public List<PlayerEntity> Players { get; set; } = [];
    public List<RoomQuestionEntity> Questions { get; set; } = [];
}

// Copied at game start so later quiz edits or shuffles never change past results.
public class RoomQuestionEntity
{
    public required string RoomCode { get; set; }
    public int Number { get; set; }
    public required string Text { get; set; }
    public List<string> Options { get; set; } = [];
    public int CorrectIndex { get; set; }
    // Null = never played (the game ended first).
    public DateTime? ClosedAt { get; set; }
}

// Saved when the question closes. No row means the player didn't answer in time.
public class PlayerAnswerEntity
{
    public required string RoomCode { get; set; }
    public int PlayerId { get; set; }
    public int QuestionNumber { get; set; }
    public int ChosenIndex { get; set; }
    public int ResponseTimeMs { get; set; }
    public int PointsEarned { get; set; }
}

// Player ids are numbered 1, 2, 3... within each room.
public class PlayerEntity
{
    public required string RoomCode { get; set; }
    public int Id { get; set; }
    public required string Nickname { get; set; }
    public PlayerColorId ColorId { get; set; }
    // Null until the game finishes.
    public int? FinalScore { get; set; }
    // Hash of the join token, so knowing a nickname isn't enough. Null for sample players.
    public string? TokenHash { get; set; }
}
