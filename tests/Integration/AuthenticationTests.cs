using System.Net;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Xunit;

public class AuthenticationTests
{
    [Theory]
    [InlineData("172.30.250.2", "https", null, 200)]
    [InlineData("::ffff:172.30.250.2", "https", null, 200)]
    [InlineData("172.30.250.3", "https", null, 403)]
    [InlineData("127.0.0.1", "https", null, 403)]
    [InlineData(null, "https", null, 403)]
    [InlineData("172.30.250.2", "http", null, 403)]
    [InlineData("172.30.250.2", "http, https", null, 403)]
    [InlineData("172.30.250.2", "https", "https", 403)]
    public async Task HttpsRequiresOneForwardedValueFromTheTrustedPeer(
        string? peer, string proto, string? secondValue, int expected)
    {
        await using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(
            host => host.UseSetting("TrustedProxyAddress", "172.30.250.2"));
        var response = await factory.Server.SendAsync(context =>
        {
            context.Connection.RemoteIpAddress = peer == null ? null : IPAddress.Parse(peer);
            context.Request.Method = "GET";
            context.Request.Scheme = "http";
            context.Request.Path = "/api/security/csrf";
            context.Request.Headers["X-Forwarded-Proto"] = secondValue == null ? proto : new[] { proto, secondValue };
        });

        Assert.Equal(expected, response.Response.StatusCode);
    }

    [Fact]
    public async Task SessionCookieIsRejectedAfterThirtyMinutes()
    {
        var clock = new TestClock();
        await using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
            host.ConfigureServices(services => services.PostConfigure<CookieAuthenticationOptions>(
                IdentityConstants.ApplicationScheme, options =>
                {
                    options.TimeProvider = clock;
                    options.Events.OnValidatePrincipal = _ => Task.CompletedTask;
                })));
        using var issueScope = factory.Services.CreateScope();
        var issue = new DefaultHttpContext { RequestServices = issueScope.ServiceProvider };
        issue.Request.Scheme = "https";
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, "test-user")], "test");
        await issue.SignInAsync(IdentityConstants.ApplicationScheme, new ClaimsPrincipal(identity));
        var cookie = Assert.Single(issue.Response.Headers.SetCookie)!.Split(';')[0];

        async Task<bool> Authenticate()
        {
            using var scope = factory.Services.CreateScope();
            var request = new DefaultHttpContext { RequestServices = scope.ServiceProvider };
            request.Request.Scheme = "https";
            request.Request.Headers.Cookie = cookie;
            return (await request.AuthenticateAsync(IdentityConstants.ApplicationScheme)).Succeeded;
        }

        clock.Now += TimeSpan.FromMinutes(30) - TimeSpan.FromSeconds(1);
        Assert.True(await Authenticate());
        clock.Now += TimeSpan.FromSeconds(2);
        Assert.False(await Authenticate());
    }

    [Fact]
    public async Task ExpiredRecoveryCodeCannotResetPassword()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var scope = factory.Services.CreateScope();
        var services = scope.ServiceProvider;
        var users = services.GetRequiredService<UserManager<IdentityUser>>();
        var options = services.GetRequiredService<IOptions<DataProtectionTokenProviderOptions>>().Value;
        var user = new IdentityUser("test@example.invalid") { SecurityStamp = Guid.NewGuid().ToString() };
        var code = await users.GeneratePasswordResetTokenAsync(user);

        Assert.Equal(TimeSpan.FromMinutes(15), options.TokenLifespan);
        Assert.True(await users.VerifyUserTokenAsync(user, users.Options.Tokens.PasswordResetTokenProvider,
            UserManager<IdentityUser>.ResetPasswordTokenPurpose, code));

        // Identity uses wall-clock time. A negative lifetime makes the same code expired without waiting.
        options.TokenLifespan = TimeSpan.FromSeconds(-1);
        var result = await users.ResetPasswordAsync(user, code, "Replacement-Password1!");
        Assert.Contains(result.Errors, error => error.Code == nameof(IdentityErrorDescriber.InvalidToken));
    }

    private sealed class TestClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = new(2026, 12, 21, 12, 0, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Now;
    }
}
