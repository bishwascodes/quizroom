using Backend.Models;

namespace Backend.Data;

// Database rows. These stay inside the backend: endpoints and the hub turn them
// into the records in Models/ (the JSON shape the frontend expects) before sending.

public class RoomEntity
{
    /// <summary>Primary key, always upper-case (e.g. "QZ4K7P").</summary>
    public required string Code { get; set; }
    public required string Title { get; set; }
    public required string Category { get; set; }
    public required string HostName { get; set; }
    public int QuestionCount { get; set; }
    public int SecondsPerQuestion { get; set; }
    public int MaxPoints { get; set; }
    public RoomStatus Status { get; set; }

    public List<PlayerEntity> Players { get; set; } = [];
    public List<QuestionEntity> Questions { get; set; } = [];
}

/// <summary>Key is (RoomCode, Id): player ids are numbered 1, 2, 3… within each room.</summary>
public class PlayerEntity
{
    public required string RoomCode { get; set; }
    public int Id { get; set; }
    public required string Nickname { get; set; }
    public PlayerColorId ColorId { get; set; }
}

/// <summary>Key is (RoomCode, Id). Id is also the question's order in the quiz.</summary>
public class QuestionEntity
{
    public required string RoomCode { get; set; }
    public int Id { get; set; }
    public required string Text { get; set; }
    public List<string> Options { get; set; } = [];
    public int CorrectIndex { get; set; }
}
