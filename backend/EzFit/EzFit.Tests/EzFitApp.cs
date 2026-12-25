using System.Net.Http.Headers;
using System.Net.Http.Json;
using EzFit.DTOs.Ai;
using EzFit.DTOs.Responses;
using EzFit.Entities;
using EzFit.Services.Interfaces;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace EzFit.Tests
{
    // The whole app on an empty database of its own, which is thrown away at the end. It needs a
    // Postgres: docker compose up -d, or another one in the variable TEST_DATABASE.
    public class EzFitApp : WebApplicationFactory<Program>, IAsyncLifetime
    {
        public const string InviteCode = "come-in";
        public const string Password = "river candle tractor";
        public const int AiLimit = 3;

        private readonly string _database = $"ezfit_test_{Guid.NewGuid():N}";

        private static string Postgres =>
            Environment.GetEnvironmentVariable("TEST_DATABASE") ?? "Host=localhost;Port=5432;Username=ezfit;Password=ezfit";

        public string ConnectionString => $"{Postgres};Database={_database};Pooling=false";

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.UseSetting("ConnectionStrings:DefaultConnection", ConnectionString);
            builder.UseSetting("Accounts:InviteCode", InviteCode);
            builder.UseSetting("AiLimits:PerPersonPerDay", AiLimit.ToString());
            foreach (var limit in new[] { "SignIn", "Log", "Api" })
                builder.UseSetting($"RateLimiting:{limit}:PermitLimit", "100000");

            builder.ConfigureTestServices(services => services.AddScoped<IAiService, FakeAi>());
        }

        public async ValueTask InitializeAsync() => await RunAsync($"CREATE DATABASE {_database}", $"{Postgres};Database=postgres");

        public override async ValueTask DisposeAsync()
        {
            await base.DisposeAsync();
            await RunAsync($"DROP DATABASE IF EXISTS {_database} WITH (FORCE)", $"{Postgres};Database=postgres");
            GC.SuppressFinalize(this);
        }

        public Task RunAsync(string sql) => RunAsync(sql, ConnectionString);

        private static async Task RunAsync(string sql, string connectionString)
        {
            await using var connection = new NpgsqlConnection(connectionString);
            await connection.OpenAsync();
            await using var command = new NpgsqlCommand(sql, connection);
            await command.ExecuteNonQueryAsync();
        }

        public Task<HttpResponseMessage> TryRegisterAsync(string email, string? inviteCode = InviteCode, string password = Password) =>
            CreateClient().PostAsJsonAsync("/api/auth/register", new { email, password, inviteCode });

        // A new person, signed in.
        public async Task<HttpClient> RegisterAsync(string email) => SignedIn(await ReadAsync<SignedInDto>(await TryRegisterAsync(email)));

        public async Task<HttpClient> SignInAsync(string email, string password = Password) =>
            SignedIn(await ReadAsync<SignedInDto>(await CreateClient().PostAsJsonAsync("/api/auth/sign-in", new { email, password })));

        public HttpClient SignedIn(SignedInDto signedIn)
        {
            var client = CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", signedIn.Token);
            return client;
        }

        public static async Task<T> ReadAsync<T>(HttpResponseMessage response)
        {
            Assert.True(response.IsSuccessStatusCode, $"{(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");
            return (await response.Content.ReadFromJsonAsync<T>(Json))!;
        }

        public static readonly System.Text.Json.JsonSerializerOptions Json = new(System.Text.Json.JsonSerializerDefaults.Web)
        {
            Converters =
            {
                new System.Text.Json.Serialization.JsonStringEnumConverter(System.Text.Json.JsonNamingPolicy.CamelCase),
                new EzFit.Json.ClockTimeConverter()
            }
        };

        // Always the same meal, whatever is sent.
        private class FakeAi : IAiService
        {
            public Task<List<AiExtractionResult>> ExtractAsync(string? message, IReadOnlyList<AiImage> images, DateTime localNow, CancellationToken cancellationToken = default) =>
                Task.FromResult<List<AiExtractionResult>>([new AiExtractionResult { Type = EntryType.Meal, Title = "Eggs", FoodKcal = 310, Confidence = 0.9m }]);
        }
    }

    public static class Entries
    {
        public static readonly string Today = DateTime.UtcNow.ToString("yyyy-MM-dd");

        public static object Meal(string title = "Eggs", Guid? clientId = null, string? date = null) =>
            new { clientId = clientId ?? Guid.NewGuid(), date = date ?? Today, type = "meal", title, foodKcal = 310, time = "08:10" };

        public static object Sleep(int minutes, bool replacesSleep = false) =>
            new { clientId = Guid.NewGuid(), date = Today, type = "sleep", totalSleepMin = minutes, replacesSleep };

        public static async Task<List<EntryDto>> AddAsync(this HttpClient client, params object[] entries) =>
            await EzFitApp.ReadAsync<List<EntryDto>>(await client.PostAsJsonAsync("/api/entry", entries));

        public static async Task<List<DayDto>> GetDaysAsync(this HttpClient client) =>
            await EzFitApp.ReadAsync<List<DayDto>>(await client.GetAsync("/api/day/list"));
    }
}
