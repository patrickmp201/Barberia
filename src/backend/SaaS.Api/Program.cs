using System.Data.Common;
using System.Net;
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
if (args is [("--provision" or "--provision-platform"), var email])
{
    await Authentication.Provision(app.Services, email, args[0] == "--provision-platform");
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
if (IPAddress.TryParse(app.Configuration["TrustedProxyAddress"], out var trustedProxy))
{
    app.Use((context, next) =>
    {
        var peer = context.Connection.RemoteIpAddress;
        if (peer?.IsIPv4MappedToIPv6 == true) peer = peer.MapToIPv4();
        var proto = context.Request.Headers["X-Forwarded-Proto"];
        if (trustedProxy.Equals(peer) && proto.Count == 1 && proto[0] == "https")
            context.Request.Scheme = "https";
        return next();
    });
}
app.MapSecurity();
app.MapGet("/api/catalog/{tenant:guid}/{branch:guid}", async (Guid tenant, Guid branch, HttpContext http,
    DbContext database, IConfiguration flags, CancellationToken ct) =>
{
    if (!http.Request.IsHttps || !flags.GetValue("Features:directory", true)) return Results.NotFound();
    var catalog = await database.Database.SqlQuery<string?>($"""
        SELECT public_catalog({tenant},{branch})::text AS "Value"
        """).SingleAsync(ct);
    return catalog is null ? Results.NotFound() : Results.Content(catalog, "application/json");
});
app.MapOpenApi("/api/openapi/{documentName}.json");
app.MapGet("/api/health/live", () => new Health("ok"));
app.MapGet("/api/health/ready", async (DbContext database, CancellationToken cancellation) =>
{
    var ready = false;
    try
    {
        var connection = database.Database.GetDbConnection();
        await connection.OpenAsync(cancellation);
        await using var command = connection.CreateCommand();
        command.CommandTimeout = 3;
        command.CommandText = "SELECT count(*) = 2 FROM public.security_schema WHERE version IN (21, 30)";
        ready = await command.ExecuteScalarAsync(cancellation) is true;
    }
    catch (DbException)
    {
        // Connection and schema failures share the same public status.
    }
    return Results.Json(new Health(ready ? "ok" : "unavailable"), statusCode: ready ? 200 : 503);
}).Produces<Health>().Produces<Health>(503);
app.Run();

public sealed record Health(string Status);
public partial class Program;
