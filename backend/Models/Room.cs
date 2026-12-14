namespace Backend.Models;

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

public enum QuizPacing
{
    Timed,
    HostAdvances,
}

public record Player(int Id, string Nickname, PlayerColorId ColorId);

public record Room(
    string Code,
    string Title,
    string Category,
    string HostName,
    int QuestionCount,
    int SecondsPerQuestion,
    int MaxPoints,
    RoomStatus Status,
    int? CurrentQuestion, // 1-based while in progress, null otherwise
    IReadOnlyList<Player> Players,
    // Public: nicknames and scores only, what every player saw at game over.
    IReadOnlyList<LeaderboardEntry>? FinalStandings = null);
