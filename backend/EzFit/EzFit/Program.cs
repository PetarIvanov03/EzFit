using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using EzFit.Data;
using EzFit.Json;
using EzFit.Middleware;
using EzFit.Options;
using EzFit.Repositories;
using EzFit.Repositories.Interfaces;
using EzFit.Services;
using EzFit.Services.Interfaces;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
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

            builder.Services.AddScoped<IUserRepository, UserRepository>();
            builder.Services.AddScoped<IDayRepository, DayRepository>();
            builder.Services.AddScoped<IEntryRepository, EntryRepository>();
            builder.Services.AddScoped<IProfileRepository, ProfileRepository>();

            builder.Services.AddScoped<IEntryService, EntryService>();
            builder.Services.AddScoped<IAiService, GeminiAiService>();
            builder.Services.AddScoped<ICurrentUserProvider, StaticCurrentUserProvider>();

            builder.Services.Configure<UploadsOptions>(builder.Configuration.GetSection(UploadsOptions.SectionName));
            builder.Services.Configure<RateLimitingOptions>(builder.Configuration.GetSection(RateLimitingOptions.SectionName));
            builder.Services.Configure<SecurityOptions>(builder.Configuration.GetSection(SecurityOptions.SectionName));
            builder.Services.Configure<CurrentUserOptions>(builder.Configuration.GetSection(CurrentUserOptions.SectionName));
            builder.Services.Configure<GeminiOptions>(builder.Configuration.GetSection(GeminiOptions.SectionName));

            // Kestrel and form limits come from the same Uploads settings the controller checks.
            var uploadsOptions = builder.Configuration.GetSection(UploadsOptions.SectionName).Get<UploadsOptions>() ?? new UploadsOptions();
            builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = uploadsOptions.MaxTotalBytes);
            builder.Services.Configure<FormOptions>(options => options.MultipartBodyLengthLimit = uploadsOptions.MaxTotalBytes);

            // Npgsql 10 tries Kerberos encryption first. The container has no library for it and the
            // connection to Neon uses TLS anyway, so without this every start logs an error.
            var connectionString = new NpgsqlConnectionStringBuilder(builder.Configuration.GetConnectionString("DefaultConnection"))
            {
                GssEncryptionMode = GssEncryptionMode.Disable
            }.ConnectionString;

            builder.Services.AddDbContext<AppDbContext>(options =>
                options.UseNpgsql(
                    connectionString,
                    npgsqlOptions => npgsqlOptions
                        .CommandTimeout(30)
                        .EnableRetryOnFailure(maxRetryCount: 3, maxRetryDelay: TimeSpan.FromSeconds(5), errorCodesToAdd: null)));

            builder.Services.AddHttpClient("Gemini", (services, client) =>
            {
                client.BaseAddress = new Uri(services.GetRequiredService<IOptions<GeminiOptions>>().Value.BaseUrl);
                client.Timeout = TimeSpan.FromSeconds(60);
            });

            builder.Services.AddCors(options =>
            {
                options.AddPolicy("Frontend", policy =>
                {
                    policy.WithOrigins("http://localhost:5173", "https://ez-fit.vercel.app")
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

            if (string.IsNullOrEmpty(builder.Configuration[$"{SecurityOptions.SectionName}:ApiKey"]))
            {
                app.Logger.LogWarning(
                    "Security:ApiKey is not configured — the /api endpoints are not protected by the shared API key gate.");
            }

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
            app.UseMiddleware<ApiKeyMiddleware>();
            app.UseRateLimiter();
            app.UseAuthorization();
            app.MapControllers();

            app.Run();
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

                // Partitioned on the (forwarded-header-corrected) client IP — see UseForwardedHeaders above.
                options.AddPolicy("log", context => PerClient(context, limits.Log));
                options.AddPolicy("api", context => PerClient(context, limits.Api));
            });
        }

        private static RateLimitPartition<string> PerClient(HttpContext context, RateLimitPolicyOptions limit) =>
            RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = limit.PermitLimit,
                    Window = TimeSpan.FromSeconds(limit.WindowSeconds),
                    QueueLimit = 0
                });
    }
}
