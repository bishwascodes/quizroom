namespace Backend.Services;

public static class Scoring
{
    // Correct answers only: instant = maxPoints, last moment = half.
    public static int CalculatePoints(int responseTimeMs, int timeLimitMs, int maxPoints)
    {
        var fractionUsed = Math.Clamp((double)responseTimeMs / timeLimitMs, 0, 1);
        // AwayFromZero matches JavaScript's Math.round for positive numbers.
        return (int)Math.Round(maxPoints * (1 - fractionUsed / 2), MidpointRounding.AwayFromZero);
    }
}
