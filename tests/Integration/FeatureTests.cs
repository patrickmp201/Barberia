using Microsoft.Extensions.Configuration;
using Xunit;

public class FeatureTests
{
    [Fact]
    public void RejectsCyclesUnknownReferencesAndWrongScope()
    {
        Assert.Throws<ArgumentException>(() => new Features(new()
            { ["a"] = new(true, "x", "b"), ["b"] = new(true, "x", "a") }));
        Assert.Throws<ArgumentException>(() => new Features(new() { ["a"] = new(true, "x", "b") }));
        Assert.Throws<ArgumentException>(() => new Features(new()
            { ["a"] = new(false, "x", "b"), ["b"] = new(true, "x") }));
    }

    [Fact]
    public void RequiresCoveragePermissionGrantAndAllDependencies()
    {
        var branch = Guid.NewGuid();
        var flags = new ConfigurationManager();
        Grant[] rights = [new(null,"*","coverage"), new(branch,"*","coverage"),
            new(null,"directory","grant"), new(null,"schedule","grant"), new(branch,"queue","grant")];
        string[] Resolve(Grant[] grants) => Features.Catalog.Resolve(branch, grants, ["queue.read"], flags);
        Assert.Equal(["queue"], Resolve(rights));
        foreach (var grant in rights) Assert.Empty(Resolve(rights.Except([grant]).ToArray()));
        Assert.Empty(Resolve([..rights, new(null,"directory","disabled")]));
        Assert.Empty(Resolve([..rights, new(branch,"schedule","exclude")]));
        Assert.Empty(Features.Catalog.Resolve(branch, rights, [], flags));
        flags["Features:directory"] = "false";
        Assert.Empty(Resolve(rights));
        flags["Features:directory"] = "true";
        Assert.Empty(Resolve([]));
        Assert.Equal(["queue"], Resolve(rights));
    }
}
