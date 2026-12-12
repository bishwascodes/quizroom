using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data;

/// <summary>
/// Starting data, added when the app starts with an empty database (first run, or
/// after deleting quizroom.db). Same rooms and questions the frontend used to hard-code.
///   QZ4K7P – lobby (joinable)
///   STRT42 – game already started
///   DONE99 – game finished
/// </summary>
public static class SeedData
{
    public static async Task EnsureSeededAsync(QuizRoomDbContext db)
    {
        if (await db.Rooms.AnyAsync()) return;

        db.Rooms.AddRange(Rooms());
        await db.SaveChangesAsync();
    }

    private static List<RoomEntity> Rooms() =>
    [
        new RoomEntity
        {
            Code = "QZ4K7P",
            Title = "World Capitals",
            Category = "Geography",
            HostName = "Bishwas",
            QuestionCount = 12,
            SecondsPerQuestion = 20,
            MaxPoints = 1000,
            Status = RoomStatus.Lobby,
            Players = Players("QZ4K7P",
                ("QuizWhiz", PlayerColorId.Blue),
                ("Bishwas", PlayerColorId.Red),
                ("MapleMoose", PlayerColorId.Green),
                ("Kiwi", PlayerColorId.Amber),
                ("ByteSize", PlayerColorId.Blue),
                ("LunaTic", PlayerColorId.Red),
                ("Captain Q", PlayerColorId.Green)),
            Questions = Questions("QZ4K7P",
                ("What is the capital of Japan?", ["Osaka", "Kyoto", "Tokyo", "Hiroshima"], 2),
                ("What is the capital of Brazil?", ["São Paulo", "Rio de Janeiro", "Salvador", "Brasília"], 3),
                ("What is the capital of Italy?", ["Rome", "Milan", "Naples", "Venice"], 0),
                ("What is the capital of Australia?", ["Sydney", "Canberra", "Melbourne", "Perth"], 1),
                ("What is the capital of Canada?", ["Toronto", "Vancouver", "Ottawa", "Montreal"], 2),
                ("What is the capital of Turkey?", ["Istanbul", "Ankara", "Izmir", "Antalya"], 1),
                ("What is the capital of Egypt?", ["Cairo", "Alexandria", "Giza", "Luxor"], 0),
                ("What is the capital of Switzerland?", ["Zurich", "Geneva", "Bern", "Basel"], 2),
                ("What is the capital of New Zealand?", ["Auckland", "Wellington", "Christchurch", "Queenstown"], 1),
                ("What is the capital of Morocco?", ["Casablanca", "Marrakesh", "Fez", "Rabat"], 3),
                ("What is the capital of South Korea?", ["Seoul", "Busan", "Incheon", "Daegu"], 0),
                ("What is the capital of Vietnam?", ["Ho Chi Minh City", "Hanoi", "Da Nang", "Hue"], 1)),
        },
        new RoomEntity
        {
            Code = "STRT42",
            Title = "Space Science",
            Category = "Science",
            HostName = "Bishwas",
            QuestionCount = 10,
            SecondsPerQuestion = 15,
            MaxPoints = 1000,
            Status = RoomStatus.InProgress,
            Players = Players("STRT42", ("Orbit", PlayerColorId.Blue), ("Comet", PlayerColorId.Amber)),
        },
        new RoomEntity
        {
            Code = "DONE99",
            Title = "90s Movies",
            Category = "Entertainment",
            HostName = "Bishwas",
            QuestionCount = 8,
            SecondsPerQuestion = 20,
            MaxPoints = 1000,
            Status = RoomStatus.Finished,
            Players = Players("DONE99", ("PopcornPal", PlayerColorId.Red)),
        },
    ];

    /// <summary>Numbers players 1, 2, 3… in the order given.</summary>
    private static List<PlayerEntity> Players(string roomCode, params (string Nickname, PlayerColorId Color)[] players) =>
        players.Select((p, i) => new PlayerEntity
        {
            RoomCode = roomCode,
            Id = i + 1,
            Nickname = p.Nickname,
            ColorId = p.Color,
        }).ToList();

    /// <summary>Numbers questions 1, 2, 3… in the order given.</summary>
    private static List<QuestionEntity> Questions(string roomCode, params (string Text, string[] Options, int CorrectIndex)[] questions) =>
        questions.Select((q, i) => new QuestionEntity
        {
            RoomCode = roomCode,
            Id = i + 1,
            Text = q.Text,
            Options = [.. q.Options],
            CorrectIndex = q.CorrectIndex,
        }).ToList();
}
