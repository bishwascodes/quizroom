namespace Backend.Services;

public static class Scoring
{
    /// <summary>
    /// Points for a CORRECT answer (wrong answers always get 0).
    /// Instant answer → maxPoints, answer at the last moment → half of maxPoints.
    ///
    ///   points = round(maxPoints × (1 − (responseTime / timeLimit) / 2))
    ///
    /// Port of frontend/src/utils/scoring.ts — keep the two in sync until the mock is removed.
    /// </summary>
    public static int CalculatePoints(int responseTimeMs, int timeLimitMs, int maxPoints)
    {
        var fractionUsed = Math.Clamp((double)responseTimeMs / timeLimitMs, 0, 1);
        // AwayFromZero matches JavaScript's Math.round for positive numbers.
        return (int)Math.Round(maxPoints * (1 - fractionUsed / 2), MidpointRounding.AwayFromZero);
    }
}
