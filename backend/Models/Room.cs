namespace Backend.Models;

// What the API sends. Mirrors frontend/src/types/room.ts.
// Enums are sent as kebab-case strings ("in-progress", "purple"), configured in Program.cs.

/// <summary>
/// Lobby: the host opened the room and players can join.
/// InProgress: the host started the game; joining is closed.
/// Finished: the game is over.
/// </summary>
public enum RoomStatus
{
    Lobby,
    InProgress,
    Finished,
}

public enum PlayerColorId
{
    Purple,
    Red,
    Blue,
    Amber,
    Green,
    Dark,
}

public record Player(int Id, string Nickname, PlayerColorId ColorId);

public record Room(
    string Code,
    string Title,
    string Category,
    string HostName,
    int QuestionCount,
    int SecondsPerQuestion,
    int MaxPoints, // most points a fast, correct answer can earn
    RoomStatus Status,
    IReadOnlyList<Player> Players);
