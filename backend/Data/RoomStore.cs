using Backend.Models;
using Backend.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data;

public abstract record JoinResult
{
    // Only the token's hash is stored, so this is the one chance to hand it out.
    public record Joined(Player Player, string Token) : JoinResult;
    public record RoomNotFound : JoinResult;
    public record RoomClosed(RoomStatus Status) : JoinResult;
    public record InvalidNickname(NicknameProblem Problem) : JoinResult;
}

public abstract record LeaveResult
{
    public record Left(int PlayerId) : LeaveResult;
    public record NotFound : LeaveResult;
    public record GameStarted : LeaveResult;
}

public class RoomStore(QuizRoomDbContext db)
{
    // Serializes joins so a nickname race gets a clean "Taken"; the unique index is the backstop.
    private static readonly SemaphoreSlim JoinLock = new(1, 1);

    // SQLITE_CONSTRAINT_UNIQUE: https://www.sqlite.org/rescode.html#constraint_unique
    private const int SqliteUniqueConstraint = 2067;

    public async Task<Room?> FindAsync(string code)
    {
        var normalized = Normalize(code);
        var room = await db.Rooms
            .AsNoTracking()
            .Where(r => r.Code == normalized)
            .Select(r => new Room(
                r.Code,
                r.Quiz.Title,
                r.Quiz.Category,
                r.Quiz.Host.DisplayName,
                r.Quiz.Questions.Count,
                r.Quiz.SecondsPerQuestion,
                r.Quiz.MaxPoints,
                r.Status,
                r.CurrentQuestion,
                r.Players.OrderBy(p => p.Id)
                    .Select(p => new Player(p.Id, p.Nickname, p.ColorId))
                    .ToList(),
                null))
            .FirstOrDefaultAsync();

        return room is { Status: RoomStatus.Finished }
            ? room with { FinalStandings = await FinalStandings.ReadAsync(db, room.Code) }
            : room;
    }

    // Includes the answers: never send these to players as-is.
    public async Task<List<Question>> GetQuestionsAsync(string code)
    {
        var normalized = Normalize(code);
        var questions = await db.Rooms
            .AsNoTracking()
            .Where(r => r.Code == normalized)
            .SelectMany(r => r.Quiz.Questions)
            .OrderBy(q => q.Id)
            .ToListAsync();
        return questions.Select(q => q.ToModel()).ToList();
    }

    public async Task<Player?> FindPlayerByTokenAsync(string code, string? token)
    {
        if (string.IsNullOrEmpty(token)) return null;
        var hash = PlayerTokens.Hash(token);
        var player = await db.Players
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.RoomCode == Normalize(code) && p.TokenHash == hash);
        return player?.ToModel();
    }

    // Lobby only: deleting the row frees the nickname. Once started, players stay in the results.
    public async Task<LeaveResult> LeaveAsync(string code, string? token)
    {
        if (string.IsNullOrEmpty(token)) return new LeaveResult.NotFound();
        var hash = PlayerTokens.Hash(token);
        var normalized = Normalize(code);

        // Same lock as joining, so a leave and a join never interleave.
        await JoinLock.WaitAsync();
        try
        {
            var player = await db.Players
                .FirstOrDefaultAsync(p => p.RoomCode == normalized && p.TokenHash == hash);
            if (player is null) return new LeaveResult.NotFound();
            var status = await db.Rooms.Where(r => r.Code == normalized).Select(r => r.Status).FirstAsync();
            if (status != RoomStatus.Lobby) return new LeaveResult.GameStarted();

            db.Players.Remove(player);
            await db.SaveChangesAsync();
            return new LeaveResult.Left(player.Id);
        }
        finally
        {
            JoinLock.Release();
        }
    }

    public async Task<JoinResult> JoinAsync(string code, string? nickname, PlayerColorId colorId)
    {
        await JoinLock.WaitAsync();
        try
        {
            var room = await db.Rooms
                .Include(r => r.Players)
                .FirstOrDefaultAsync(r => r.Code == Normalize(code));

            if (room is null) return new JoinResult.RoomNotFound();
            if (room.Status != RoomStatus.Lobby) return new JoinResult.RoomClosed(room.Status);

            var problem = NicknameValidator.Check(nickname, room.Players.Select(p => p.Nickname));
            if (problem != NicknameProblem.None) return new JoinResult.InvalidNickname(problem);

            var (token, tokenHash) = PlayerTokens.Create();
            var player = new PlayerEntity
            {
                RoomCode = room.Code,
                Id = room.Players.Count == 0 ? 1 : room.Players.Max(p => p.Id) + 1,
                Nickname = nickname!.Trim(),
                ColorId = colorId,
                TokenHash = tokenHash,
            };
            room.Players.Add(player);
            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException ex) when (ex.InnerException is SqliteException { SqliteExtendedErrorCode: SqliteUniqueConstraint })
            {
                db.ChangeTracker.Clear();
                return new JoinResult.InvalidNickname(NicknameProblem.Taken);
            }

            return new JoinResult.Joined(player.ToModel(), token);
        }
        finally
        {
            JoinLock.Release();
        }
    }

    private static string Normalize(string code) => code.Trim().ToUpperInvariant();
}
