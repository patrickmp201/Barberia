using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using System.Net.Mail;

using Login = Microsoft.AspNetCore.Identity.SignInManager<Microsoft.AspNetCore.Identity.IdentityUser>;
using Users = Microsoft.AspNetCore.Identity.UserManager<Microsoft.AspNetCore.Identity.IdentityUser>;

public record Credentials(string Email, string Password);
public record Recovery(string Email);
public record Reset(string Email, string Code, string Password);

public static class Authentication
{
    public static void AddSecurity(this WebApplicationBuilder builder)
    {
        var services = builder.Services;
        services.AddDbContext<Accounts>(options =>
            options.UseNpgsql(builder.Configuration.GetConnectionString("Database")));
        services.AddIdentityCore<IdentityUser>(options =>
        {
            options.User.RequireUniqueEmail = true;
            options.Password.RequiredLength = 12;
            options.SignIn.RequireConfirmedEmail = true;
            options.Lockout.MaxFailedAccessAttempts = 5;
        }).AddEntityFrameworkStores<Accounts>().AddSignInManager().AddDefaultTokenProviders();
        services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
        services.AddAuthorization();
        services.ConfigureApplicationCookie(options =>
        {
            options.Cookie.Name = "__Host-session";
            options.Cookie.HttpOnly = true;
            options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.ExpireTimeSpan = TimeSpan.FromMinutes(30);
            options.SlidingExpiration = false;
            options.Events.OnValidatePrincipal = async context =>
            {
                await SecurityStampValidator.ValidatePrincipalAsync(context);
                context.ShouldRenew = false;
            };
        });
        services.Configure<SecurityStampValidatorOptions>(o => o.ValidationInterval = TimeSpan.Zero);
        services.Configure<DataProtectionTokenProviderOptions>(o => o.TokenLifespan = TimeSpan.FromMinutes(15));
        services.AddAntiforgery(o =>
        {
            o.HeaderName = "X-CSRF";
            o.Cookie.Name = "__Host-csrf";
            o.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            o.Cookie.SameSite = SameSiteMode.Strict;
        });
        services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = 429;
            o.AddFixedWindowLimiter("accounts", limiter =>
            {
                limiter.PermitLimit = 30;
                limiter.Window = TimeSpan.FromMinutes(1);
            });
        });
    }

    public static void MapSecurity(this WebApplication app)
    {
        app.UseRateLimiter();
        app.UseAuthentication();
        app.UseAuthorization();
        var api = app.MapGroup("/api/security").RequireAuthorization();
        api.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            if (!http.Request.IsHttps) return Results.StatusCode(403);
            var csrf = http.RequestServices.GetRequiredService<IAntiforgery>();
            if (!HttpMethods.IsGet(http.Request.Method) && !await csrf.IsRequestValidAsync(http))
                return Results.BadRequest();
            return await next(context);
        });
        api.MapGet("/csrf", (IAntiforgery csrf, HttpContext http) =>
            Results.Ok(new { token = csrf.GetAndStoreTokens(http).RequestToken })).AllowAnonymous();
        var account = api.MapGroup("/account").RequireRateLimiting("accounts");
        account.MapPost("/login", async (Credentials input, Login login) =>
        {
            if (!Valid(input.Email) || input.Password is not { Length: > 0 and <= 256 }) return Results.BadRequest();
            var result = await login.PasswordSignInAsync(input.Email, input.Password, false, true);
            return result.Succeeded ? Results.NoContent() : Results.Unauthorized();
        }).AllowAnonymous();
        account.MapPost("/logout", async (HttpContext http, Users users, Login login) =>
        {
            var user = await users.GetUserAsync(http.User);
            if (user == null || !(await users.UpdateSecurityStampAsync(user)).Succeeded) return Results.Conflict();
            await login.SignOutAsync();
            return Results.NoContent();
        });
        account.MapPost("/recover", async (Recovery input, Users users, CancellationToken ct) =>
        {
            if (!Valid(input.Email)) return Results.BadRequest();
            var user = await users.FindByEmailAsync(input.Email);
            if (user is { EmailConfirmed: true, Email: not null })
            {
                var code = await users.GeneratePasswordResetTokenAsync(user);
                using var mail = new MailMessage("access@example.invalid", user.Email, "Recuperar acceso", code);
                using var smtp = new SmtpClient("mailpit", 1025);
                try { await smtp.SendMailAsync(mail, ct); }
                catch (SmtpException) { app.Logger.LogWarning("Correo local no disponible"); }
            }
            return Results.Accepted();
        }).AllowAnonymous();
        account.MapPost("/reset", async (Reset input, Users users) =>
        {
            if (!Valid(input.Email) || input.Code is not { Length: > 0 and <= 2048 }
                || input.Password is not { Length: >= 12 and <= 256 }) return Results.BadRequest();
            var user = await users.FindByEmailAsync(input.Email);
            return user != null && (await users.ResetPasswordAsync(user, input.Code, input.Password)).Succeeded
                ? Results.NoContent() : Results.BadRequest();
        }).AllowAnonymous();
        Access.Map(api);
    }

    private static bool Valid(string email) => email is { Length: <= 254 }
        && MailAddress.TryCreate(email, out var parsed) && parsed.Address == email;

    public static async Task Provision(IServiceProvider services, string email)
    {
        using var scope = services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<Users>();
        var password = await Console.In.ReadLineAsync();
        if (!Valid(email) || !email.EndsWith("@example.invalid", StringComparison.Ordinal)
            || password is not { Length: >= 12 and <= 256 }
            || !(await users.CreateAsync(new IdentityUser(email) { Email = email, EmailConfirmed = true }, password)).Succeeded)
            throw new InvalidOperationException("Cuenta ficticia no creada");
    }
}
