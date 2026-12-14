using Backend.Services;

namespace Backend.Tests.Unit;

public class ScoringTests
{
    [Theory]
    [InlineData(0, 1000)] // instant
    [InlineData(5_000, 750)] // halfway through a 10 s question
    [InlineData(2_000, 900)] // 20% of the time used -> lose 10%
    [InlineData(10_000, 500)] // the last moment
    public void Points_drop_from_full_to_half_over_the_time_limit(int responseMs, int expected) =>
        Assert.Equal(expected, Scoring.CalculatePoints(responseMs, timeLimitMs: 10_000, maxPoints: 1000));

    [Fact]
    public void Faster_answers_never_earn_fewer_points()
    {
        var previous = int.MaxValue;
        for (var ms = 0; ms <= 20_000; ms += 250)
        {
            var points = Scoring.CalculatePoints(ms, 20_000, 1000);
            Assert.True(points <= previous, $"{ms} ms earned {points}, more than a faster answer ({previous})");
            previous = points;
        }
    }

    [Theory]
    [InlineData(-500, 1000)] // clock skew: never more than the maximum
    [InlineData(99_000, 500)] // late: never less than half
    public void Times_outside_the_limit_are_clamped(int responseMs, int expected) =>
        Assert.Equal(expected, Scoring.CalculatePoints(responseMs, 10_000, 1000));

    [Fact]
    public void Halves_round_up_like_JavaScript_Math_round() =>
        // 1 point * (1 - 1/2) = 0.5 -> 1, like the frontend (banker's rounding would give 0)
        Assert.Equal(1, Scoring.CalculatePoints(10_000, 10_000, 1));
}
