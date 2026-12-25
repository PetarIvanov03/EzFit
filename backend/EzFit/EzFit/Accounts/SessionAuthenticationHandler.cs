using System.Security.Claims;
using System.Text.Encodings.Web;
using EzFit.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EzFit.Accounts
{
    // "Authorization: Bearer <token>", looked up in the database on every request. A device that was
    // signed out, or a person who was removed, gets nothing more from the very next one.
    public class SessionAuthenticationHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "Session";
        public const string OwnerRole = "owner";
        public const string SessionIdClaim = "session";

        // A phone in use stays signed in; one left in a drawer signs itself out.
        public static readonly TimeSpan Lifetime = TimeSpan.FromDays(90);
        private static readonly TimeSpan ExtendAfter = TimeSpan.FromDays(1);

        private const string Prefix = "Bearer ";
        private const int TokenLength = 64;

        private readonly AppDbContext _context;

        public SessionAuthenticationHandler(
            AppDbContext context,
            IOptionsMonitor<AuthenticationSchemeOptions> options,
            ILoggerFactory logger,
            UrlEncoder encoder) : base(options, logger, encoder)
        {
            _context = context;
        }

        protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var header = Request.Headers.Authorization.ToString();
            if (!header.StartsWith(Prefix, StringComparison.OrdinalIgnoreCase) || header.Length != Prefix.Length + TokenLength)
                return AuthenticateResult.NoResult();

            var hash = Secrets.Hash(header[Prefix.Length..]);
            var now = DateTime.UtcNow;

            var session = await _context.Sessions
                .Where(s => s.TokenHash == hash && s.ExpiresAt > now)
                .Select(s => new { s.Id, s.UserId, s.LastUsedAt, s.User.IsOwner })
                .SingleOrDefaultAsync(Context.RequestAborted);

            if (session is null)
                return AuthenticateResult.Fail("Unknown or expired session.");

            // Once a day is enough, a write on every request is not.
            if (now - session.LastUsedAt > ExtendAfter)
                await _context.Sessions
                    .Where(s => s.Id == session.Id)
                    .ExecuteUpdateAsync(s => s.SetProperty(x => x.LastUsedAt, now).SetProperty(x => x.ExpiresAt, now + Lifetime), Context.RequestAborted);

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, session.UserId.ToString()),
                new(SessionIdClaim, session.Id.ToString())
            };
            if (session.IsOwner)
                claims.Add(new Claim(ClaimTypes.Role, OwnerRole));

            var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, SchemeName));
            return AuthenticateResult.Success(new AuthenticationTicket(principal, SchemeName));
        }
    }
}
