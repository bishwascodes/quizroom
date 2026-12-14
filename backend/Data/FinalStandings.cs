using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data;

// Shared so the host's session screen and the public room lookup rank the same way.
public static class FinalStandings
{
    // Null when no scores were saved (a game ended without the engine).
    public static async Task<List<LeaderboardEntry>?> ReadAsync(QuizRoomDbContext db, string code)
    {
        var players = await db.Players
            .AsNoTracking()
            .Where(p => p.RoomCode == code && p.FinalScore != null)
            .Select(p => new { p.Id, p.Nickname, Score = p.FinalScore!.Value })
            .ToListAsync();
        if (players.Count == 0) return null;

        return players
            .OrderByDescending(p => p.Score)
            .ThenBy(p => p.Nickname, StringComparer.OrdinalIgnoreCase)
            .Select((p, i) => new LeaderboardEntry(p.Id, p.Nickname, p.Score, i + 1, IsYou: false))
            .ToList();
    }
}
