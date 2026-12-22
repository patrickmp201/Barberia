using System.Globalization;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

public sealed record ConfigurationEdit(Guid? Id, int Revision, bool Active, string Reason, JsonElement Data);
public sealed record ConfigurationRow(Guid Id, bool Active, int Revision, string Data);
public sealed record BranchRegistration(string Name, string Reason);
public sealed record BusinessRegistration(string Name, string Location, string Reason);
public sealed record ConfigurationRestore(Guid Id, int Revision, string Reason);
public sealed record ConfigurationAudit(int Revision, string? Previous, string Current, string Reason, DateTime Occurred);

public static class BusinessConfiguration
{
    private const int MaximumImageBytes = 128 * 1024;
    private static readonly Dictionary<string, string> Capabilities = new()
    {
        ["business"] = "directory", ["location"] = "directory", ["worker"] = "directory",
        ["service"] = "directory", ["hours"] = "schedule", ["commission"] = "directory",
        ["product"] = "directory", ["theme"] = "directory", ["settings"] = "directory",
        ["business-settings"] = "directory", ["schedule-settings"] = "schedule"
    };

    private static bool BusinessScope(string kind) => kind is "business" or "business-settings";

    public static void MapOnboarding(RouteGroupBuilder api)
    {
        var registration = api.MapGroup("/registration");
        registration.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            var db = http.RequestServices.GetRequiredService<DbContext>();
            await using var tx = await db.Database.BeginTransactionAsync(http.RequestAborted);
            await Access.Assignments(db,http.User,Guid.Empty,Guid.Empty,http.RequestAborted);
            var result = await next(context);
            await tx.CommitAsync(http.RequestAborted);
            return result;
        });
        registration.MapGet("/", async (DbContext db, CancellationToken ct) => new
        {
            allowed = await db.Database.SqlQueryRaw<bool>("SELECT can_register_business() AS \"Value\"").SingleAsync(ct)
        });
        registration.MapPost("/", async (BusinessRegistration input, DbContext db, CancellationToken ct) =>
        {
            if (!ValidRegistrationText(input.Name,100) || !ValidRegistrationText(input.Location,100)
                || !ValidRegistrationText(input.Reason,160)) return Results.BadRequest();
            var id = await db.Database.SqlQuery<Guid?>($"""
                SELECT register_business({input.Name},{input.Location},{input.Reason}) AS "Value"
                """).SingleAsync(ct);
            return id.HasValue ? Results.Ok(new { tenantId = id }) : Results.Forbid();
        });
    }

    private static bool ValidRegistrationText(string value,int max) => !string.IsNullOrWhiteSpace(value)
        && value.Length <= max && !value.Any(char.IsControl);

    public static void Map(RouteGroupBuilder scoped)
    {
        var configuration = scoped.MapGroup("/configuration/{kind}");
        configuration.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            var kind = (string)http.Request.RouteValues["kind"]!;
            if (!Capabilities.TryGetValue(kind, out var capability)) return Results.NotFound();
            var permissions = (string[])http.Items["permissions"]!;
            if (!permissions.Contains("members.manage")) return Results.Forbid();
            var db = http.RequestServices.GetRequiredService<DbContext>();
            var tenant = Guid.Parse((string)http.Request.RouteValues["tenant"]!);
            var branch = Guid.Parse((string)http.Request.RouteValues["branch"]!);
            var features = await Access.Resolve(db, tenant, branch, permissions,
                http.RequestServices.GetRequiredService<IConfiguration>(), http.RequestAborted);
            return features.Contains(capability) ? await next(context) : Results.Forbid();
        });
        configuration.MapGet("/", async (Guid tenant, Guid branch, string kind, DbContext db, CancellationToken ct) =>
        {
            Guid? scope = BusinessScope(kind) ? null : branch;
            var rows = await db.Database.SqlQuery<ConfigurationRow>($"""
                SELECT id AS "Id", active AS "Active", revision AS "Revision", data::text AS "Data"
                FROM business_configuration
                WHERE tenant_id={tenant} AND branch_id IS NOT DISTINCT FROM {scope} AND kind={kind}
                ORDER BY data->>'name', id
                """).ToArrayAsync(ct);
            return rows.Select(row => new
            {
                row.Id, row.Active, row.Revision, Data = JsonSerializer.Deserialize<JsonElement>(row.Data)
            }).ToArray();
        });
        configuration.MapPost("/", Save);
        configuration.MapGet("/{id:guid}/history", async (Guid tenant, Guid branch, string kind, Guid id,
            DbContext db, CancellationToken ct) => await Audit(db,tenant,branch,kind,id).ToArrayAsync(ct));
        configuration.MapPost("/restore", async (Guid tenant, Guid branch, string kind, ConfigurationRestore input,
            DbContext db, HttpContext http, CancellationToken ct) =>
        {
            if (!((string[])http.Items["permissions"]!).Contains("configuration.revert")) return Results.Forbid();
            if (input.Id == Guid.Empty || input.Revision <= 0) return Results.BadRequest();
            var version = await Audit(db,tenant,branch,kind,input.Id).FirstOrDefaultAsync(ct);
            if (version == null || version.Revision != input.Revision) return Results.Conflict();
            var snapshot = JsonSerializer.Deserialize<JsonElement>(version.Previous ?? version.Current);
            return await Save(tenant,branch,kind,new ConfigurationEdit(input.Id,input.Revision,
                version.Previous != null && snapshot.GetProperty("active").GetBoolean(),
                input.Reason,snapshot.GetProperty("data")),db,ct);
        });
        scoped.MapPost("/branches", async (Guid tenant, Guid branch, BranchRegistration input, DbContext db,
            HttpContext http, IConfiguration flags, CancellationToken ct) =>
        {
            var permissions = (string[])http.Items["permissions"]!;
            if (!permissions.Contains("members.manage")
                || !(await Access.Resolve(db, tenant, branch, permissions, flags, ct)).Contains("directory"))
                return Results.Forbid();
            if (string.IsNullOrWhiteSpace(input.Name) || input.Name.Length > 100 || input.Name.Any(char.IsControl)
                || string.IsNullOrWhiteSpace(input.Reason) || input.Reason.Length > 160)
                return Results.BadRequest();
            var id = await db.Database.SqlQuery<Guid?>($"""
                SELECT register_branch({tenant},{branch},{input.Name},{input.Reason}) AS "Value"
                """).SingleAsync(ct);
            return id is null ? Results.Forbid() : Results.Ok(new { branchId = id });
        });
    }

    private static IQueryable<ConfigurationAudit> Audit(DbContext db, Guid tenant, Guid branch, string kind, Guid id)
    {
        Guid? scope = BusinessScope(kind) ? null : branch;
        return db.Database.SqlQuery<ConfigurationAudit>($"""
            SELECT (current_value->>'revision')::int AS "Revision",previous::text AS "Previous",
                   current_value::text AS "Current",reason AS "Reason",occurred AS "Occurred"
            FROM security_event WHERE tenant_id={tenant} AND branch_id IS NOT DISTINCT FROM {scope}
              AND kind='business_configuration' AND current_value->>'id'={id.ToString()}
              AND current_value->>'kind'={kind}
            ORDER BY security_event.id DESC LIMIT 100
            """).OrderByDescending(change => change.Revision);
    }

    private static async Task<IResult> Save(Guid tenant, Guid branch, string kind, ConfigurationEdit edit,
        DbContext db, CancellationToken ct)
    {
        if (edit.Revision < 0 || (edit.Revision == 0) != (edit.Id == null)
            || string.IsNullOrWhiteSpace(edit.Reason) || edit.Reason.Length > 160 || !Valid(kind, edit.Data))
            return Results.BadRequest();

        Guid? scope = BusinessScope(kind) ? null : branch;
        var id = kind switch
        {
            "business" or "business-settings" => tenant,
            "location" or "theme" or "settings" or "schedule-settings" => branch,
            _ => edit.Id ?? Guid.NewGuid()
        };
        if (edit.Id.HasValue && edit.Id != id) return Results.BadRequest();
        if (edit.Data.TryGetProperty("workerId", out var worker)
            && !await db.Database.SqlQuery<int>($"""
                SELECT 1 AS "Value" FROM business_configuration
                WHERE tenant_id={tenant} AND branch_id={branch} AND kind='worker' AND id={worker.GetGuid()} AND active
                """).AnyAsync(ct))
            return Results.BadRequest();
        if (kind == "hours" && edit.Active)
        {
            var increment = await db.Database.SqlQuery<int>($"""
                SELECT coalesce((SELECT (data->>'timeIncrement')::int FROM business_configuration
                    WHERE tenant_id={tenant} AND branch_id={branch} AND kind='schedule-settings' AND active),5) AS "Value"
                """).SingleAsync(ct);
            var start = TimeOnly.ParseExact(edit.Data.GetProperty("start").GetString()!, "HH:mm", CultureInfo.InvariantCulture);
            var end = TimeOnly.ParseExact(edit.Data.GetProperty("end").GetString()!, "HH:mm", CultureInfo.InvariantCulture);
            if ((start.Hour * 60 + start.Minute) % increment != 0 || (end.Hour * 60 + end.Minute) % increment != 0)
                return Results.BadRequest();
        }

        var json = edit.Data.GetRawText();
        var count = edit.Revision == 0
                ? await db.Database.ExecuteSqlAsync($"""
                    INSERT INTO business_configuration(tenant_id,branch_id,kind,id,data,active,reason)
                    VALUES({tenant},{scope},{kind},{id},{json}::jsonb,{edit.Active},{edit.Reason})
                    ON CONFLICT DO NOTHING
                    """, ct)
                : await db.Database.ExecuteSqlAsync($"""
                    UPDATE business_configuration
                    SET data={json}::jsonb, active={edit.Active}, reason={edit.Reason}, revision=revision+1
                    WHERE tenant_id={tenant} AND branch_id IS NOT DISTINCT FROM {scope}
                      AND kind={kind} AND id={id} AND revision={edit.Revision}
                    """, ct);
        return count == 1 ? Results.NoContent() : Results.Conflict();
    }

    public static bool Valid(string kind, JsonElement data)
    {
        if (data.ValueKind != JsonValueKind.Object) return false;
        var fields = data.EnumerateObject().ToArray();
        bool Exact(params string[] names) => fields.Length == names.Length && names.All(key => data.TryGetProperty(key, out _));
        bool Text(string key, int max) => data.TryGetProperty(key, out var value)
            && value.ValueKind == JsonValueKind.String && value.GetString() is { Length: > 0 } text
            && text.Length <= max && !string.IsNullOrWhiteSpace(text) && !text.Any(char.IsControl);
        bool Number(string key, decimal min, decimal max, int decimals = 0) =>
            data.TryGetProperty(key, out var value) && value.ValueKind == JsonValueKind.Number
            && value.TryGetDecimal(out var number) && number >= min && number <= max
            && decimal.Round(number, decimals) == number;
        bool Boolean(string key) => data.TryGetProperty(key, out var value)
            && value.ValueKind is JsonValueKind.True or JsonValueKind.False;
        bool Worker() => data.TryGetProperty("workerId", out var value)
            && value.ValueKind == JsonValueKind.String && value.TryGetGuid(out var id) && id != Guid.Empty;
        bool Time(string key, out TimeOnly time)
        {
            time = default;
            return Text(key, 5) && TimeOnly.TryParseExact(data.GetProperty(key).GetString(), "HH:mm",
                CultureInfo.InvariantCulture, DateTimeStyles.None, out time);
        }
        bool Zone()
        {
            if (!Text("timeZone", 64)) return false;
            var zone = data.GetProperty("timeZone").GetString()!;
            return TimeZoneInfo.TryConvertIanaIdToWindowsId(zone, out _)
                && TimeZoneInfo.TryFindSystemTimeZoneById(zone, out _);
        }
        bool Image()
        {
            if (!Text("image", MaximumImageBytes * 4 / 3 + 32) || !Text("alt", 160)) return false;
            var source = data.GetProperty("image").GetString()!;
            const string prefix = "data:image/png;base64,";
            if (!source.StartsWith(prefix, StringComparison.Ordinal)) return false;
            var bytes = new byte[MaximumImageBytes];
            return Convert.TryFromBase64Chars(source.AsSpan(prefix.Length), bytes, out var length)
                && length >= 33 && bytes.AsSpan(0, 16).SequenceEqual(
                    new byte[] {137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82})
                && System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(bytes.AsSpan(16, 4)) is > 0 and <= 1200
                && System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(bytes.AsSpan(20, 4)) is > 0 and <= 1200;
        }

        return kind switch
        {
            "business" => Exact("name", "description") && Text("name", 100) && Text("description", 500),
            "location" => Exact("name", "address", "timeZone") && Text("name", 100) && Text("address", 240) && Zone(),
            "worker" => Exact("name", "title") && Text("name", 100) && Text("title", 100),
            "service" => (Exact("name", "price", "duration", "visible")
                || (Exact("name", "price", "duration", "visible", "image", "alt") && Image())) && Text("name", 100)
                && Number("price", 0, 999999, 2) && Number("duration", 5, 1440) && Boolean("visible"),
            "product" => (Exact("name", "price", "visible")
                || (Exact("name", "price", "visible", "image", "alt") && Image())) && Text("name", 100)
                && Number("price", 0, 999999, 2) && Boolean("visible"),
            "hours" => Exact("workerId", "day", "start", "end", "break") && Worker()
                && Number("day", 1, 7) && Time("start", out var start) && Time("end", out var end)
                && start < end && Boolean("break"),
            "commission" => Exact("workerId", "percent") && Worker() && Number("percent", 0, 100, 2),
            "theme" => (Exact("name", "description", "dark") || (
                    (Exact("name", "description", "dark", "accent")
                        || (Exact("name", "description", "dark", "accent", "image", "alt") && Image()))
                    && Text("accent", 6) && data.GetProperty("accent").GetString() is "blue" or "forest" or "plum"))
                && Text("name", 100) && Text("description", 500) && Boolean("dark"),
            "settings" or "business-settings" => Exact("displayPrices") && Boolean("displayPrices"),
            "schedule-settings" => Exact("timeIncrement") && Number("timeIncrement", 5, 60),
            _ => false
        };
    }

}
