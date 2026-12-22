using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

public record Assignment(Guid TenantId, Guid BranchId, string Business, string Location, string Role);
public record Member(string Email, string Role, bool Active, int Revision);
public record Change(string Email, string Role, bool Active, int Revision, string Reason);

public static class Access
{
    private static readonly Dictionary<string, string[]> Permissions = new()
    {
        ["owner"] = ["members.manage", "configuration.revert", "directory.read", "schedule.read", "queue.read"],
        ["administrator"] = ["directory.read", "schedule.read", "queue.read"],
        ["reception"] = ["schedule.read", "queue.read"],
        ["cashier"] = ["directory.read"],
        ["worker"] = ["schedule.read"]
    };

    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/contexts", async (ClaimsPrincipal actor, DbContext db, CancellationToken ct) =>
        {
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            return await Assignments(db, actor, Guid.Empty, Guid.Empty, ct);
        });
        var scoped = api.MapGroup("/{tenant:guid}/{branch:guid}");
        scoped.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            var db = http.RequestServices.GetRequiredService<DbContext>();
            var ct = http.RequestAborted;
            var tenant = Guid.Parse((string)http.Request.RouteValues["tenant"]!);
            var branch = Guid.Parse((string)http.Request.RouteValues["branch"]!);
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            var assignment = (await Assignments(db, http.User, tenant, branch, ct))
                .SingleOrDefault(a => a.TenantId == tenant && a.BranchId == branch);
            if (assignment == null || !Permissions.TryGetValue(assignment.Role, out var permissions))
                return Results.Forbid();
            http.Items["permissions"] = permissions;
            var result = await next(context);
            await tx.CommitAsync(ct);
            return result;
        });
        BusinessConfiguration.Map(scoped);
        scoped.MapGet("/actions", async (Guid tenant, Guid branch, DbContext db, HttpContext http,
            IConfiguration config, CancellationToken ct) =>
        {
            var permissions = (string[])http.Items["permissions"]!;
            return new { permissions, features = await Resolve(db, tenant, branch, permissions, config, ct) };
        });
        var members = scoped.MapGroup("/members");
        members.AddEndpointFilter((context, next) =>
            ((string[])context.HttpContext.Items["permissions"]!).Contains("members.manage")
                ? next(context) : ValueTask.FromResult<object?>(Results.Forbid()));
        members.MapGet("/", async (Guid tenant, Guid branch, DbContext db, CancellationToken ct) =>
            await db.Database.SqlQuery<Member>($"""
                SELECT u."Email" AS "Email",role AS "Role",active AS "Active",revision AS "Revision"
                FROM membership JOIN "AspNetUsers" u ON u."Id"=user_id WHERE tenant_id={tenant} AND branch_id={branch}
                """).ToArrayAsync(ct));
        members.MapPut("/", async (Guid tenant, Guid branch, Change edit, DbContext db, ClaimsPrincipal actor,
            CancellationToken ct) =>
        {
            if (edit.Role == null || !Permissions.ContainsKey(edit.Role) || edit.Role == "owner"
                || edit.Revision < 0 || string.IsNullOrWhiteSpace(edit.Reason) || edit.Reason.Length > 160
                || edit.Email is not { Length: > 0 and <= 254 }) return Results.BadRequest();
            var user = await db.Database.SqlQuery<string>($"""
                SELECT "Id" AS "Value" FROM "AspNetUsers" WHERE "NormalizedEmail"={edit.Email.ToUpperInvariant()}
                """).SingleOrDefaultAsync(ct);
            if (user == null || user == actor.FindFirstValue(ClaimTypes.NameIdentifier)) return Results.Conflict();
            await db.Database.ExecuteSqlAsync($"SELECT set_config('app.reason',{edit.Reason},true)", ct);
            var count = edit.Revision == 0
                ? await db.Database.ExecuteSqlAsync($"""
                    INSERT INTO membership(tenant_id,branch_id,user_id,role,active)
                    VALUES({tenant},{branch},{user},{edit.Role},{edit.Active}) ON CONFLICT DO NOTHING
                    """, ct)
                : await db.Database.ExecuteSqlAsync($"""
                    UPDATE membership SET role={edit.Role}, active={edit.Active}, revision=revision+1
                    WHERE tenant_id={tenant} AND branch_id={branch} AND user_id={user}
                      AND revision={edit.Revision} AND role<>'owner'
                    """, ct);
            return count == 1 ? Results.NoContent() : Results.Conflict();
        });
    }

    public static async Task<string[]> Resolve(DbContext db, Guid tenant, Guid branch, string[] permissions,
        IConfiguration config, CancellationToken ct)
    {
        var grants = await db.Database.SqlQuery<Grant>($"""
            SELECT branch_id AS "BranchId",feature AS "Feature",effect AS "Effect" FROM entitlement
            WHERE tenant_id={tenant} AND (branch_id IS NULL OR branch_id={branch})
            AND starts<=now() AND ends>now()
            """).ToArrayAsync(ct);
        var disabled = await db.Database.SqlQuery<string>($"""
            SELECT feature AS "Value" FROM feature_flag
            WHERE tenant_id={tenant} AND (branch_id IS NULL OR branch_id={branch}) AND NOT enabled
            """).ToArrayAsync(ct);
        return Features.Catalog.Resolve(branch, grants, permissions, config, disabled);
    }

    public static async Task<Assignment[]> Assignments(DbContext db, ClaimsPrincipal actor,
        Guid tenant, Guid branch, CancellationToken ct)
    {
        var id = actor.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new InvalidOperationException();
        await db.Database.ExecuteSqlAsync($"""
            SELECT set_config('app.actor',{id},true),set_config('app.tenant',{tenant.ToString()},true),
                   set_config('app.branch',{branch.ToString()},true)
            """, ct);
        return await db.Database.SqlQueryRaw<Assignment>("""
            SELECT tenant_id AS "TenantId",branch_id AS "BranchId",business AS "Business",
                   location AS "Location",role AS "Role" FROM contexts()
            """).ToArrayAsync(ct);
    }
}
