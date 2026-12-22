using System.Security.Claims;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

public sealed record PlatformLocation(Guid TenantId, Guid BranchId, string Business, string Location);
public sealed record PlatformFlag(string Feature, bool Business, bool Enabled, int Revision, string Reason, bool Revert);
public sealed record PlatformRight(string Feature, bool Business, string Effect, string Origin,
    DateTimeOffset Starts, DateTimeOffset Ends, int Revision, string Reason, bool Revert);
public sealed record PlatformEvent(long Id, string Kind, string Current, string? Previous, string Reason, DateTime Occurred);
public sealed record PlatformState(bool Business, bool Active, int Revision);
public sealed record PlatformStateEdit(bool Business, bool Active, int Revision, string Reason);

public static class PlatformConfiguration
{
    public static void Map(RouteGroupBuilder security)
    {
        var platform = security.MapGroup("/platform");
        platform.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            if (!http.User.HasClaim("amr", "mfa") || http.User.FindFirstValue(ClaimTypes.NameIdentifier) is not { } actor)
                return Results.Forbid();
            var db = http.RequestServices.GetRequiredService<DbContext>();
            var ct = http.RequestAborted;
            var tenant = http.Request.RouteValues["tenant"] as string ?? "";
            var branch = http.Request.RouteValues["branch"] as string ?? "";
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            await db.Database.ExecuteSqlAsync($"""
                SELECT set_config('app.actor',{actor},true),set_config('app.tenant',{tenant},true),
                       set_config('app.branch',{branch},true),set_config('app.platform_mfa','true',true)
                """, ct);
            var result = await next(context);
            await tx.CommitAsync(ct);
            return result;
        });
        platform.MapGet("/contexts", async (DbContext db, CancellationToken ct) =>
            await db.Database.SqlQueryRaw<PlatformLocation>("""
                SELECT tenant_id AS "TenantId",branch_id AS "BranchId",business AS "Business",location AS "Location"
                FROM platform_contexts()
                """).ToArrayAsync(ct));
        var local = platform.MapGroup("/{tenant:guid}/{branch:guid}");
        local.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            var db = http.RequestServices.GetRequiredService<DbContext>();
            return await Allowed(db, Guid.Parse((string)http.Request.RouteValues["tenant"]!),
                Guid.Parse((string)http.Request.RouteValues["branch"]!), false, http.RequestAborted)
                ? await next(context) : Results.Forbid();
        });
        local.MapGet("/history", async (Guid tenant, Guid branch, DbContext db, CancellationToken ct) =>
            await db.Database.SqlQuery<PlatformEvent>($"""
                SELECT id AS "Id",kind AS "Kind",current_value::text AS "Current",previous::text AS "Previous",
                       reason AS "Reason",occurred AS "Occurred"
                FROM security_event
                WHERE tenant_id={tenant} AND (branch_id IS NULL OR branch_id={branch})
                  AND kind IN ('feature_flag','entitlement','platform_state')
                ORDER BY id DESC LIMIT 100
                """).ToArrayAsync(ct));
        local.MapPost("/flag", SaveFlag);
        local.MapPost("/right", SaveRight);
        local.MapGet("/state", async (Guid tenant, Guid branch, DbContext db, CancellationToken ct) =>
            await db.Database.SqlQuery<PlatformState>($"""
                SELECT business AS "Business",active AS "Active",revision AS "Revision" FROM platform_states({tenant},{branch})
                """).ToArrayAsync(ct));
        local.MapPost("/state", async (Guid tenant, Guid branch, PlatformStateEdit input, DbContext db, CancellationToken ct) =>
        {
            if (!Valid(input.Reason,input.Revision) || input.Revision == 0) return Results.BadRequest();
            Guid? target = input.Business ? null : branch;
            var canManage = await db.Database.SqlQuery<bool>($"""
                SELECT platform_scope({tenant},{target},true) AS "Value"
                """).SingleAsync(ct);
            if (!canManage) return Results.Forbid();
            var changed = await db.Database.SqlQuery<bool>($"""
                SELECT switch_platform_state({tenant},{branch},{input.Business},{input.Active},{input.Revision},{input.Reason}) AS "Value"
                """).SingleAsync(ct);
            return changed ? Results.NoContent() : Results.Conflict();
        });
    }

    private static Task<bool> Allowed(DbContext db, Guid tenant, Guid? branch, bool revert, CancellationToken ct) =>
        db.Database.SqlQuery<bool>($"""
            SELECT platform_scope({tenant},{branch},false,{revert}) AS "Value"
            """).SingleAsync(ct);

    private static bool Valid(string reason, int revision) =>
        revision >= 0 && !string.IsNullOrWhiteSpace(reason) && reason.Length <= 160;

    private static async Task<IResult> SaveFlag(Guid tenant, Guid branch, PlatformFlag input, DbContext db, CancellationToken ct)
    {
        Guid? target = input.Business ? null : branch;
        if (!Valid(input.Reason,input.Revision) || input.Feature == null || !Features.Supports(input.Feature,!input.Business))
            return Results.BadRequest();
        if (!await Allowed(db,tenant,target,input.Revert,ct)) return Results.Forbid();

        var enabled = input.Enabled;
        if (input.Revert)
        {
            var audit = await Latest(db,tenant,target,"feature_flag",input.Feature,"",ct);
            if (audit == null || Revision(audit) != input.Revision) return Results.Conflict();
            enabled = audit.Previous == null || JsonSerializer.Deserialize<JsonElement>(audit.Previous)
                .GetProperty("enabled").GetBoolean();
        }
        var count = input.Revision == 0
            ? await db.Database.ExecuteSqlAsync($"""
                INSERT INTO feature_flag(tenant_id,branch_id,feature,enabled,reason)
                VALUES ({tenant},{target},{input.Feature},{enabled},{input.Reason}) ON CONFLICT DO NOTHING
                """, ct)
            : await db.Database.ExecuteSqlAsync($"""
                UPDATE feature_flag SET enabled={enabled},revision=revision+1,reason={input.Reason}
                WHERE tenant_id={tenant} AND branch_id IS NOT DISTINCT FROM {target}
                  AND feature={input.Feature} AND revision={input.Revision}
                """, ct);
        return count == 1 ? Results.NoContent() : Results.Conflict();
    }

    private static async Task<IResult> SaveRight(Guid tenant, Guid branch, PlatformRight input, DbContext db, CancellationToken ct)
    {
        Guid? target = input.Business ? null : branch;
        var coverage = input.Feature == "*" && input.Effect == "coverage";
        if (!Valid(input.Reason,input.Revision) || input.Feature == null || (!coverage
            && (!Features.Supports(input.Feature,!input.Business) || input.Effect is not ("grant" or "exclude" or "disabled"))))
            return Results.BadRequest();
        if (!await Allowed(db,tenant,target,input.Revert,ct)) return Results.Forbid();

        var starts = input.Starts.ToUniversalTime();
        var ends = input.Ends.ToUniversalTime();
        var origin = input.Origin;
        if (input.Revert)
        {
            var audit = await Latest(db,tenant,target,"entitlement",input.Feature,input.Effect,ct);
            if (audit == null || Revision(audit) != input.Revision) return Results.Conflict();
            var prior = JsonSerializer.Deserialize<JsonElement>(audit.Previous ?? audit.Current);
            origin = prior.GetProperty("origin").GetString()!;
            starts = prior.GetProperty("starts").GetDateTimeOffset().ToUniversalTime();
            ends = prior.GetProperty("ends").GetDateTimeOffset().ToUniversalTime();
            if (audit.Previous == null)
            {
                ends = DateTimeOffset.UtcNow;
                if (starts >= ends) starts = ends.AddTicks(-10);
            }
        }
        if (origin is not ("trial" or "pilot") || starts >= ends
            || starts.Year < 2000 || ends.Year > 9998) return Results.BadRequest();
        var count = input.Revision == 0
            ? await db.Database.ExecuteSqlAsync($"""
                INSERT INTO entitlement(tenant_id,branch_id,feature,effect,origin,starts,ends,reason)
                VALUES ({tenant},{target},{input.Feature},{input.Effect},{origin},{starts},{ends},{input.Reason})
                ON CONFLICT DO NOTHING
                """, ct)
            : await db.Database.ExecuteSqlAsync($"""
                UPDATE entitlement SET origin={origin},starts={starts},ends={ends},revision=revision+1,reason={input.Reason}
                WHERE tenant_id={tenant} AND branch_id IS NOT DISTINCT FROM {target}
                  AND feature={input.Feature} AND effect={input.Effect} AND revision={input.Revision}
                """, ct);
        return count == 1 ? Results.NoContent() : Results.Conflict();
    }

    private static Task<PlatformEvent?> Latest(DbContext db, Guid tenant, Guid? branch, string kind,
        string feature, string effect, CancellationToken ct) =>
        db.Database.SqlQuery<PlatformEvent>($"""
            SELECT id AS "Id",kind AS "Kind",current_value::text AS "Current",previous::text AS "Previous",
                   reason AS "Reason",occurred AS "Occurred"
            FROM security_event WHERE tenant_id={tenant} AND branch_id IS NOT DISTINCT FROM {branch} AND kind={kind}
              AND current_value->>'feature'={feature} AND coalesce(current_value->>'effect','')={effect}
            ORDER BY id DESC LIMIT 1
            """).SingleOrDefaultAsync(ct);

    private static int Revision(PlatformEvent change) =>
        JsonSerializer.Deserialize<JsonElement>(change.Current).GetProperty("revision").GetInt32();
}
