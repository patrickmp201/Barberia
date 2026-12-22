public record Capability(bool Local, string Permission, params string[] Requires);
public record Grant(Guid? BranchId, string Feature, string Effect);

public sealed class Features
{
    public static readonly Features Catalog = new(new Dictionary<string, Capability>
    {
        ["directory"] = new(false, "directory.read"),
        ["schedule"] = new(true, "schedule.read", "directory"),
        ["queue"] = new(true, "queue.read", "schedule")
    });

    private readonly Dictionary<string, Capability> definitions;

    public Features(Dictionary<string, Capability> definitions)
    {
        this.definitions = definitions;
        var path = new HashSet<string>();
        void Validate(string key)
        {
            if (!definitions.TryGetValue(key, out var capability) || !path.Add(key))
                throw new ArgumentException("Invalid dependency");
            foreach (var requirement in capability.Requires)
            {
                Validate(requirement);
                if (!capability.Local && definitions[requirement].Local)
                    throw new ArgumentException("Invalid scope");
            }
            path.Remove(key);
        }
        foreach (var key in definitions.Keys) Validate(key);
    }

    public static bool Supports(string feature, bool local) =>
        Catalog.definitions.TryGetValue(feature, out var capability) && (!local || capability.Local);

    public string[] Resolve(Guid branch, Grant[] rights, string[] permissions, IConfiguration flags,
        string[]? disabled = null)
    {
        bool Enabled(string key)
        {
            var capability = definitions[key];
            Guid? scope = capability.Local ? branch : null;
            var matches = rights.Where(r => r.Feature == key && (r.BranchId == null || r.BranchId == scope)).ToArray();
            return flags.GetValue($"Features:{key}", true) && !(disabled?.Contains(key) ?? false)
                && rights.Any(r => r.BranchId == scope && r.Feature == "*" && r.Effect == "coverage")
                && matches.Any(r => r.Effect == "grant")
                && !matches.Any(r => r.Effect is "exclude" or "disabled")
                && capability.Requires.All(Enabled);
        }
        return definitions.Keys.Where(k => permissions.Contains(definitions[k].Permission) && Enabled(k)).ToArray();
    }
}
