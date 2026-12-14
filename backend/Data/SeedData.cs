using Backend.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data;

public static class SeedData
{
    // Local dev only, documented in README.md. Not for real deployments.
    public const string DemoHostEmail = "host@example.com";
    public const string DemoHostPassword = "quizroom123";

    public static async Task EnsureSeededAsync(QuizRoomDbContext db)
    {
        // Checked separately so an older database without hosts still gets the demo account.
        var host = await db.Hosts.FirstOrDefaultAsync(h => h.Email == DemoHostEmail);
        if (host is null && !await db.Hosts.AnyAsync())
        {
            host = DemoHost();
            db.Hosts.Add(host);
        }

        if (host is not null && !await db.Quizzes.AnyAsync() && !await db.Rooms.AnyAsync())
            host.Quizzes.AddRange(Quizzes());

        await db.SaveChangesAsync();
    }

    private static HostEntity DemoHost()
    {
        var host = new HostEntity { Email = DemoHostEmail, DisplayName = "Bishwas" };
        host.PasswordHash = new PasswordHasher<HostEntity>().HashPassword(host, DemoHostPassword);
        return host;
    }

    private static DateTime Utc(int year, int month, int day, int hour = 19) => new(year, month, day, hour, 0, 0, DateTimeKind.Utc);

    private static List<QuizEntity> Quizzes()
    {
        var now = DateTime.UtcNow;
        return
        [
            new QuizEntity
            {
                Title = "World Capitals",
                Category = "Geography",
                SecondsPerQuestion = 20,
                MaxPoints = 1000,
                IsRandomized = true,
                Pacing = QuizPacing.Timed,
                CreatedAt = Utc(2026, 11, 25),
                Questions = Questions(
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
                Rooms =
                [
                    new RoomEntity
                    {
                        Code = "QZ4K7P",
                        Status = RoomStatus.Lobby,
                        CreatedAt = now,
                        Players = Players("QZ4K7P",
                            ("QuizWhiz", PlayerColorId.Blue, null),
                            ("Bishwas", PlayerColorId.Red, null),
                            ("MapleMoose", PlayerColorId.Green, null),
                            ("Kiwi", PlayerColorId.Amber, null),
                            ("ByteSize", PlayerColorId.Blue, null),
                            ("LunaTic", PlayerColorId.Red, null),
                            ("Captain Q", PlayerColorId.Green, null)),
                    },
                ],
            },
            new QuizEntity
            {
                Title = "Intro to Chemistry",
                Category = "Science",
                SecondsPerQuestion = 30,
                MaxPoints = 1000,
                Pacing = QuizPacing.HostAdvances,
                CreatedAt = Utc(2026, 12, 10),
                Questions = Questions(
                    ("What is the chemical symbol for gold?", ["Ag", "Au", "Gd", "Go"], 1),
                    ("What is the most abundant gas in Earth's atmosphere?", ["Oxygen", "Carbon dioxide", "Nitrogen", "Argon"], 2),
                    ("What is the pH of pure water at 25 °C?", ["5", "7", "9", "14"], 1),
                    ("Which particle has a negative charge?", ["Proton", "Neutron", "Electron", "Nucleus"], 2),
                    ("What is H₂O more commonly called?", ["Hydrogen peroxide", "Water", "Salt", "Ammonia"], 1),
                    ("Which element has the atomic number 1?", ["Helium", "Hydrogen", "Lithium", "Carbon"], 1)),
            },
            new QuizEntity
            {
                Title = "90s Movie Night",
                Category = "Movies",
                SecondsPerQuestion = 30,
                MaxPoints = 1000,
                Pacing = QuizPacing.Timed,
                CreatedAt = Utc(2026, 11, 15),
                Questions = Questions(
                    ("Who directed Titanic (1997)?", ["Steven Spielberg", "James Cameron", "Ridley Scott", "Ron Howard"], 1),
                    ("In The Matrix (1999), which pill does Neo take?", ["Blue", "Red", "Green", "Yellow"], 1),
                    ("Which 1994 film says \"Life is like a box of chocolates\"?", ["Forrest Gump", "Pulp Fiction", "The Lion King", "Speed"], 0),
                    ("Which 1993 film brings dinosaurs back to life in an island park?", ["Jumanji", "Jurassic Park", "The Land Before Time", "Godzilla"], 1),
                    ("Which 1995 film was the first fully computer-animated feature?", ["A Bug's Life", "Toy Story", "Antz", "Monsters, Inc."], 1),
                    ("In Home Alone (1990), where does Kevin's family fly to?", ["London", "Paris", "Rome", "New York"], 1)),
                Rooms =
                [
                    Finished("DONE99", Utc(2026, 11, 21),
                        ("PopcornQueen", PlayerColorId.Red, 5820),
                        ("ReelDeal", PlayerColorId.Blue, 5140),
                        ("VHSHero", PlayerColorId.Green, 4310),
                        ("PopcornPal", PlayerColorId.Red, 3925),
                        ("Rewind", PlayerColorId.Amber, 2100),
                        ("NachoAverage", PlayerColorId.Purple, 980)),
                ],
            },
            new QuizEntity
            {
                Title = "US History Basics",
                Category = "History",
                SecondsPerQuestion = 20,
                MaxPoints = 1000,
                IsRandomized = true,
                Pacing = QuizPacing.Timed,
                CreatedAt = Utc(2026, 11, 1),
                Questions = Questions(
                    ("In which year was the Declaration of Independence signed?", ["1776", "1789", "1812", "1865"], 0),
                    ("Who was the first President of the United States?", ["Thomas Jefferson", "John Adams", "George Washington", "Benjamin Franklin"], 2),
                    ("Which war was fought between the Union and the Confederacy?", ["Revolutionary War", "Civil War", "War of 1812", "Spanish–American War"], 1),
                    ("Which 1803 purchase roughly doubled the size of the United States?", ["Alaska Purchase", "Gadsden Purchase", "Louisiana Purchase", "Florida Purchase"], 2),
                    ("Who gave the \"I Have a Dream\" speech in 1963?", ["Malcolm X", "Martin Luther King Jr.", "Rosa Parks", "John Lewis"], 1),
                    ("In which year did Apollo 11 land on the Moon?", ["1965", "1969", "1972", "1975"], 1)),
                Rooms =
                [
                    Finished("H4R8WN", Utc(2026, 11, 14),
                        ("LibertyBell", PlayerColorId.Blue, 5440),
                        ("EagleEye", PlayerColorId.Amber, 4980),
                        ("Founders4", PlayerColorId.Red, 4010),
                        ("Patriot", PlayerColorId.Green, 3800),
                        ("HistoryBuff", PlayerColorId.Purple, 2120)),
                ],
            },
            new QuizEntity
            {
                Title = "Planet Earth",
                Category = "Science",
                SecondsPerQuestion = 10,
                MaxPoints = 1000,
                Pacing = QuizPacing.Timed,
                CreatedAt = Utc(2026, 10, 20),
                Questions = Questions(
                    ("What is the largest ocean on Earth?", ["Atlantic", "Indian", "Arctic", "Pacific"], 3),
                    ("What is the tallest mountain above sea level?", ["K2", "Mount Everest", "Kilimanjaro", "Denali"], 1),
                    ("What is the longest river in Africa?", ["Congo", "Niger", "Nile", "Zambezi"], 2),
                    ("What is the largest hot desert in the world?", ["Gobi", "Kalahari", "Sahara", "Arabian"], 2),
                    ("How many continents are there?", ["5", "6", "7", "8"], 2),
                    ("Which layer of Earth lies directly beneath the crust?", ["Outer core", "Mantle", "Inner core", "Atmosphere"], 1),
                    ("Which gas do plants take from the air for photosynthesis?", ["Oxygen", "Nitrogen", "Carbon dioxide", "Helium"], 2),
                    ("What mainly causes ocean tides?", ["Wind", "The Moon's gravity", "Earth's core", "Ocean currents"], 1)),
                Rooms =
                [
                    Finished("E2K6PD", Utc(2026, 11, 3),
                        ("NovaFox", PlayerColorId.Purple, 6310),
                        ("TerraTom", PlayerColorId.Green, 5980),
                        ("GlacierGal", PlayerColorId.Blue, 4410),
                        ("Volcano", PlayerColorId.Red, 3200)),
                    new RoomEntity
                    {
                        Code = "STRT42",
                        Status = RoomStatus.InProgress,
                        CurrentQuestion = 6,
                        CreatedAt = now,
                        StartedAt = now,
                        Players = Players("STRT42",
                            ("Orbit", PlayerColorId.Blue, null),
                            ("Comet", PlayerColorId.Amber, null)),
                    },
                ],
            },
            new QuizEntity
            {
                Title = "JavaScript Fundamentals",
                Category = "Programming",
                SecondsPerQuestion = 30,
                MaxPoints = 1000,
                Pacing = QuizPacing.HostAdvances,
                CreatedAt = Utc(2026, 10, 10),
                Questions = Questions(
                    ("Which keyword declares a variable that can't be reassigned?", ["var", "let", "const", "static"], 2),
                    ("What does typeof null return?", ["\"null\"", "\"object\"", "\"undefined\"", "\"number\""], 1),
                    ("Which array method adds an item to the end?", ["push()", "pop()", "shift()", "slice()"], 0),
                    ("What is the result of 2 + \"2\"?", ["4", "\"22\"", "NaN", "An error"], 1),
                    ("Which operator checks both value and type?", ["=", "==", "===", "!="], 2),
                    ("What does JSON.parse do?", ["Turns a value into a JSON string", "Turns a JSON string into a value", "Fetches JSON from a URL", "Only checks JSON syntax"], 1)),
                Rooms =
                [
                    Finished("J5F2Q8", Utc(2026, 10, 29),
                        ("AsyncAva", PlayerColorId.Purple, 5100),
                        ("NullPointer", PlayerColorId.Dark, 4800),
                        ("Closure", PlayerColorId.Blue, 3200),
                        ("ByteMe", PlayerColorId.Green, 2100)),
                ],
            },
        ];
    }

    private static RoomEntity Finished(string code, DateTime finishedAt, params (string Nickname, PlayerColorId Color, int? Score)[] players) =>
        new()
        {
            Code = code,
            Status = RoomStatus.Finished,
            CreatedAt = finishedAt.AddMinutes(-30),
            StartedAt = finishedAt.AddMinutes(-20),
            FinishedAt = finishedAt,
            Players = Players(code, players),
        };

    private static List<PlayerEntity> Players(string roomCode, params (string Nickname, PlayerColorId Color, int? Score)[] players) =>
        players.Select((p, i) => new PlayerEntity
        {
            RoomCode = roomCode,
            Id = i + 1,
            Nickname = p.Nickname,
            ColorId = p.Color,
            FinalScore = p.Score,
        }).ToList();

    private static List<QuestionEntity> Questions(params (string Text, string[] Options, int CorrectIndex)[] questions) =>
        questions.Select((q, i) => new QuestionEntity
        {
            Id = i + 1,
            Text = q.Text,
            Options = [.. q.Options],
            CorrectIndex = q.CorrectIndex,
        }).ToList();
}
