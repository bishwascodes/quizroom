using Backend.Models;
using Backend.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data;

public abstract record JoinResult
{
    public record Joined(Player Player) : JoinResult;
    public record RoomNotFound : JoinResult;
    public record RoomClosed(RoomStatus Status) : JoinResult;
    public record InvalidNickname(NicknameProblem Problem) : JoinResult;
}

/// <summary>
/// Reads and writes rooms through the database. Registered per request (scoped),
/// like the DbContext it uses. Room codes are matched case-insensitively.
/// </summary>
public class RoomStore(QuizRoomDbContext db)
{
    // Two players picking the same nickname at the same moment must not both get in.
    // Joins go through this lock one at a time so the second one gets a clean
    // "Taken" answer. The unique (RoomCode, Nickname) index is the backstop if
    // anything writes to the database outside this lock (another process, etc.).
    private static readonly SemaphoreSlim JoinLock = new(1, 1);

    // SQLITE_CONSTRAINT_UNIQUE: https://www.sqlite.org/rescode.html#constraint_unique
    private const int SqliteUniqueConstraint = 2067;

    public async Task<Room?> FindAsync(string code)
    {
        var room = await db.Rooms
            .AsNoTracking()
            .Include(r => r.Players)
            .FirstOrDefaultAsync(r => r.Code == Normalize(code));
        return room?.ToModel();
    }

    /// <summary>Questions in quiz order, with answers. Never send these to players as-is.</summary>
    public async Task<List<Question>> GetQuestionsAsync(string code)
    {
        var questions = await db.Questions
            .AsNoTracking()
            .Where(q => q.RoomCode == Normalize(code))
            .OrderBy(q => q.Id)
            .ToListAsync();
        return questions.Select(q => q.ToModel()).ToList();
    }

    public async Task<Player?> FindPlayerAsync(string code, string nickname)
    {
        var name = nickname.Trim().ToLowerInvariant();
        var player = await db.Players
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.RoomCode == Normalize(code) && p.Nickname.ToLower() == name);
        return player?.ToModel();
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

            var player = new PlayerEntity
            {
                RoomCode = room.Code,
                Id = room.Players.Count == 0 ? 1 : room.Players.Max(p => p.Id) + 1,
                Nickname = nickname!.Trim(),
                ColorId = colorId,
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

            return new JoinResult.Joined(player.ToModel());
        }
        finally
        {
            JoinLock.Release();
        }
    }

    private static string Normalize(string code) => code.Trim().ToUpperInvariant();
}
