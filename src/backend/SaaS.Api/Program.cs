using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.ClearProviders();
builder.Logging.AddJsonConsole();
builder.Logging.AddFilter("Microsoft.AspNetCore.Hosting.Diagnostics", LogLevel.Warning);
builder.Logging.AddFilter("Microsoft.AspNetCore.Identity", LogLevel.Error);
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Warning);
builder.AddSecurity();
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();
builder.Services.AddDbContext<DbContext>((services, options) =>
{
    var configuration = services.GetRequiredService<IConfiguration>();
    options.UseNpgsql(configuration.GetConnectionString("Database")
        ?? throw new InvalidOperationException("Falta la configuración de la base de datos."));
});

var app = builder.Build();
if (args is ["--provision", var email])
{
    await Authentication.Provision(app.Services, email);
    return;
}
app.Use(async (context, next) =>
{
    context.Response.Headers.CacheControl = "no-store";
    context.Response.Headers["X-Trace-Id"] = context.TraceIdentifier;
    await next();
    var route = (context.GetEndpoint() as RouteEndpoint)?.RoutePattern.RawText ?? "unknown";
    app.Logger.LogInformation("HTTP {Route} {StatusCode} {TraceId}",
        route, context.Response.StatusCode, context.TraceIdentifier);
});
app.UseExceptionHandler();
if (app.Configuration.GetValue<bool>("InternalCaddy"))
{
    app.Use((context, next) =>
    {
        if (context.Request.Headers["X-Forwarded-Proto"] == "https") context.Request.Scheme = "https";
        return next();
    });
}
app.MapSecurity();
app.MapOpenApi("/api/openapi/{documentName}.json");
app.MapGet("/api/health/live", () => new Health("ok"));
app.MapGet("/api/health/ready", async (DbContext database, CancellationToken cancellation) =>
{
    var ready = await database.Database.CanConnectAsync(cancellation);
    return Results.Json(new Health(ready ? "ok" : "unavailable"), statusCode: ready ? 200 : 503);
}).Produces<Health>().Produces<Health>(503);
app.Run();

public sealed record Health(string Status);
public partial class Program;
