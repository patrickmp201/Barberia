using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Hosting;
using Xunit;

public class HealthTests
{
    [Fact]
    public async Task ExposesLivenessAndContract()
    {
        await using var server = new WebApplicationFactory<Program>();
        using var client = server.CreateClient();
        Assert.Equal("{\"status\":\"ok\"}", await client.GetStringAsync("/api/health/live"));
        Assert.Contains("/api/health/ready", await client.GetStringAsync("/api/openapi/v1.json"));
    }

    [Fact]
    public async Task DatabaseFailureReturnsOnlyPublicStatus()
    {
        await using var server = new WebApplicationFactory<Program>().WithWebHostBuilder(
            host => host.UseSetting("ConnectionStrings:Database",
                "Host=127.0.0.1;Port=1;Timeout=1;Database=offline;Username=probe"));
        using var client = server.CreateClient();
        using var response = await client.GetAsync("/api/health/ready");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.True(response.Headers.Contains("X-Trace-Id"));
        Assert.True(response.Headers.CacheControl?.NoStore);
        Assert.Equal("{\"status\":\"unavailable\"}", await response.Content.ReadAsStringAsync());
    }
}
