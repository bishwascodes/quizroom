using Backend.Endpoints;

namespace Backend.Tests.Unit;

public class AccountRulesTests
{
    [Fact]
    public void A_valid_account_has_no_problem() =>
        Assert.Null(AccountRules.Check("Ana", "ana@example.com", "password123"));

    [Theory]
    [InlineData("A", "ana@example.com", "password123", "displayName")]
    [InlineData("This name is far too long for the forty limit", "ana@example.com", "password123", "displayName")]
    [InlineData("Ana", "", "password123", "email")]
    [InlineData("Ana", "not-an-email", "password123", "email")]
    [InlineData("Ana", "ana@example", "password123", "email")]
    [InlineData("Ana", "ana@example.com", "short", "password")]
    public void Reports_the_first_bad_field(string name, string email, string password, string field)
    {
        var problem = AccountRules.Check(name, email, password);
        Assert.NotNull(problem);
        Assert.Equal(field, problem.Value.Field);
    }

    [Fact]
    public void Limits_are_inclusive()
    {
        Assert.Null(AccountRules.Check("Al", "a@b.co", new string('x', 8)));
        Assert.Null(AccountRules.Check(new string('x', 40), "a@b.co", new string('x', 128)));
        Assert.Equal("password", AccountRules.Check("Al", "a@b.co", new string('x', 129))?.Field);
        Assert.Equal("email", AccountRules.Check("Al", new string('x', 250) + "@b.co", "password123")?.Field);
    }
}
