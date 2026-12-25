using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using EzFit.Accounts;
using EzFit.Data;
using EzFit.Entities;
using EzFit.Json;
using EzFit.Middleware;
using EzFit.Options;
using EzFit.Repositories;
using EzFit.Repositories.Interfaces;
using EzFit.Services;
using EzFit.Services.Interfaces;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;

namespace EzFit
{
    public class Program
    {
        public static void Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            builder.Services.AddControllers().AddJsonOptions(options =>
            {
                options.AllowInputFormatterExceptionMessages = false;
                options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
                options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false));
                options.JsonSerializerOptions.Converters.Add(new ClockTimeConverter());
            });
            builder.Services.AddEndpointsApiExplorer();
            builder.Services.AddSwaggerGen();

            builder.Services.AddScoped<IDayRepository, DayRepository>();
            builder.Services.AddScoped<IEntryRepository, EntryRepository>();
            builder.Services.AddScoped<IProfileRepository, ProfileRepository>();

            builder.Services.AddScoped<IEntryService, EntryService>();
            builder.Services.AddScoped<IAiService, GeminiAiService>();
            builder.Services.AddScoped<AiQuota>();

            builder.Services.Configure<UploadsOptions>(builder.Configuration.GetSection(UploadsOptions.SectionName));
            builder.Services.Configure<RateLimitingOptions>(builder.Configuration.GetSection(RateLimitingOptions.SectionName));
            builder.Services.Configure<AccountOptions>(builder.Configuration.GetSection(AccountOptions.SectionName));
            builder.Services.Configure<AiLimitOptions>(builder.Configuration.GetSection(AiLimitOptions.SectionName));
            builder.Services.Configure<GeminiOptions>(builder.Configuration.GetSection(GeminiOptions.SectionName));

            // Kestrel and form limits come from the same Uploads settings the controller checks.
            var uploadsOptions = builder.Configuration.GetSection(UploadsOptions.SectionName).Get<UploadsOptions>() ?? new UploadsOptions();
            builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = uploadsOptions.MaxTotalBytes);
            builder.Services.Configure<FormOptions>(options => options.MultipartBodyLengthLimit = uploadsOptions.MaxTotalBytes);

            // Npgsql 10 tries Kerberos encryption first. The container has no library for it and the
            // connection to Neon uses TLS anyway, so without this every start logs an error.
            var connection = new NpgsqlConnectionStringBuilder(builder.Configuration.GetConnectionString("DefaultConnection"))
            {
                GssEncryptionMode = GssEncryptionMode.Disable
            };

            builder.Services.AddDbContext<AppDbContext>(options =>
                options.UseNpgsql(
                    connection.ConnectionString,
                    npgsqlOptions => npgsqlOptions
                        .CommandTimeout(30)
                        .EnableRetryOnFailure(maxRetryCount: 3, maxRetryDelay: TimeSpan.FromSeconds(5), errorCodesToAdd: null)));

            AddAccounts(builder);

            builder.Services.AddHttpClient("Gemini", (services, client) =>
            {
                client.BaseAddress = new Uri(services.GetRequiredService<IOptions<GeminiOptions>>().Value.BaseUrl);
                client.Timeout = TimeSpan.FromSeconds(60);
            });

            builder.Services.AddCors(options =>
            {
                options.AddPolicy("Frontend", policy =>
                {
                    policy.WithOrigins(builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [])
                          .AllowAnyHeader()
                          .AllowAnyMethod()
                          // Without this the browser asks for permission before every single call.
                          .SetPreflightMaxAge(TimeSpan.FromHours(1));
                });
            });

            builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
            builder.Services.AddProblemDetails();

            AddRateLimits(builder);

            var app = builder.Build();

            // Work in progress must not touch what people have logged.
            if (app.Environment.IsDevelopment() && connection.Host is not ("localhost" or "127.0.0.1" or "::1"))
                throw new InvalidOperationException(
                    "In Development EzFit uses only a database on this computer. Run docker compose up -d, " +
                    "then start with dotnet run: Properties/launchSettings.json points to it.");

            if (!string.IsNullOrEmpty(builder.Configuration[$"{AccountOptions.SectionName}:{nameof(AccountOptions.OwnerResetCode)}"]))
                app.Logger.LogWarning("Accounts:OwnerResetCode is set. Remove it after the owner has a new password.");

            // A new version brings its own database changes. If they fail it does not start, and the
            // host keeps the previous version running.
            using (var scope = app.Services.CreateScope())
                scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.Migrate();

            // Render terminates TLS and forwards plain HTTP; this must run before anything
            // that reads the scheme (HTTPS redirection) or the client IP (rate limiter).
            var forwardedHeadersOptions = new ForwardedHeadersOptions
            {
                ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
            };
            forwardedHeadersOptions.KnownIPNetworks.Clear();
            forwardedHeadersOptions.KnownProxies.Clear();
            app.UseForwardedHeaders(forwardedHeadersOptions);

            app.UseExceptionHandler();
            app.UseStatusCodePages();

            if (app.Environment.IsDevelopment())
            {
                app.UseSwagger();
                app.UseSwaggerUI();
            }

            app.UseHttpsRedirection();
            app.UseCors("Frontend");
            app.UseAuthentication();
            app.UseRateLimiter();
            app.UseAuthorization();
            app.MapControllers();

            app.Run();
        }

        private static void AddAccounts(WebApplicationBuilder builder)
        {
            builder.Services.AddScoped<AccountService>();
            builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();
            builder.Services.Configure<PasswordHasherOptions>(options => options.IterationCount = 210_000);

            builder.Services
                .AddAuthentication(SessionAuthenticationHandler.SchemeName)
                .AddScheme<AuthenticationSchemeOptions, SessionAuthenticationHandler>(SessionAuthenticationHandler.SchemeName, null);

            // Closed by default: an endpoint is open to strangers only when it says so ([AllowAnonymous]).
            builder.Services.AddAuthorizationBuilder()
                .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
        }

        private static void AddRateLimits(WebApplicationBuilder builder)
        {
            var limits = builder.Configuration.GetSection(RateLimitingOptions.SectionName).Get<RateLimitingOptions>() ?? new RateLimitingOptions();

            builder.Services.AddRateLimiter(options =>
            {
                options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
                options.OnRejected = async (context, cancellationToken) =>
                {
                    if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                        context.HttpContext.Response.Headers.RetryAfter = ((int)retryAfter.TotalSeconds).ToString();

                    await Results.Problem("That was a lot at once. Wait a minute and try again.", statusCode: StatusCodes.Status429TooManyRequests)
                        .ExecuteAsync(context.HttpContext);
                };

                options.AddPolicy("signIn", context => PerAddress(context, limits.SignIn));
                options.AddPolicy("log", context => PerPerson(context, limits.Log));
                options.AddPolicy("api", context => PerPerson(context, limits.Api));
            });
        }

        // A family behind one address does not share one limit.
        private static RateLimitPartition<string> PerPerson(HttpContext context, RateLimitPolicyOptions limit) =>
            context.User.Identity is { IsAuthenticated: true }
                ? Limit($"person {context.User.GetUserId()}", limit)
                : PerAddress(context, limit);

        // The address is the real one, see UseForwardedHeaders above.
        private static RateLimitPartition<string> PerAddress(HttpContext context, RateLimitPolicyOptions limit) =>
            Limit($"address {context.Connection.RemoteIpAddress}", limit);

        private static RateLimitPartition<string> Limit(string who, RateLimitPolicyOptions limit) =>
            RateLimitPartition.GetFixedWindowLimiter(
                who,
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = limit.PermitLimit,
                    Window = TimeSpan.FromSeconds(limit.WindowSeconds),
                    QueueLimit = 0
                });
    }
}
