using System.Threading.RateLimiting;
using EzFit.Data;
using EzFit.DTOs.Requests;
using EzFit.DTOs.Responses;
using EzFit.Entities;
using EzFit.Exceptions;
using EzFit.Options;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EzFit.Accounts
{
    public class AccountService
    {
        private const string WrongSignIn = "The e-mail or the password is wrong.";
        private const string WrongReset = "The e-mail or the code is wrong, or the code is too old.";
        private static readonly TimeSpan ResetCodeLifetime = TimeSpan.FromHours(24);

        // Any number, only the same for every registration.
        private const long RegistrationLock = 20261225;

        // Guessing one person's password is slowed down no matter from how many addresses it comes.
        private static readonly PartitionedRateLimiter<string> AttemptsPerEmail = PartitionedRateLimiter.Create<string, string>(
            email => RateLimitPartition.GetFixedWindowLimiter(email, _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(15),
                QueueLimit = 0
            }));

        // Checked when there is no such person, so that the answer takes as long as for a wrong password.
        private static string? _nobodysHash;

        private readonly AppDbContext _context;
        private readonly IPasswordHasher<User> _passwordHasher;
        private readonly AccountOptions _options;

        public AccountService(AppDbContext context, IPasswordHasher<User> passwordHasher, IOptions<AccountOptions> options)
        {
            _context = context;
            _passwordHasher = passwordHasher;
            _options = options.Value;
        }

        public SignUpOptionsDto GetSignUpOptions() => new(
            _options.OpenRegistration ? "open" : string.IsNullOrWhiteSpace(_options.InviteCode) ? "closed" : "invite");

        public async Task<SignedInDto> RegisterAsync(RegisterDto dto, CancellationToken cancellationToken)
        {
            CheckInvite(dto.InviteCode);

            var email = Normalize(dto.Email);
            CheckNewPassword(dto.Password, email);
            var passwordHash = _passwordHasher.HashPassword(new User(), dto.Password);

            var user = await _context.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
            {
                _context.ChangeTracker.Clear();
                await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);

                // One at a time, or two people could both be the first.
                await _context.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock({RegistrationLock})", cancellationToken);

                var isFirst = !await _context.Users.AnyAsync(u => u.RegisteredAt != null, cancellationToken);
                var fromBefore = isFirst
                    ? await _context.Users.Where(u => u.RegisteredAt == null).OrderBy(u => u.Id).FirstOrDefaultAsync(cancellationToken)
                    : null;

                if (await _context.Users.AnyAsync(u => u.Email == email && (fromBefore == null || u.Id != fromBefore.Id), cancellationToken))
                    throw new BadInputException("There is already an account with this e-mail. Sign in instead.");

                var person = fromBefore ?? _context.Users.Add(new User { CreatedAt = DateTime.UtcNow }).Entity;
                person.Email = email;
                person.PasswordHash = passwordHash;
                person.RegisteredAt = DateTime.UtcNow;
                person.IsOwner = isFirst;

                await _context.SaveChangesAsync(cancellationToken);
                await transaction.CommitAsync(cancellationToken);
                return person;
            });

            return await StartSessionAsync(user, cancellationToken);
        }

        public async Task<SignedInDto> SignInAsync(SignInDto dto, CancellationToken cancellationToken)
        {
            var email = Normalize(dto.Email);
            CountAttempt(email);

            var user = await _context.Users.SingleOrDefaultAsync(u => u.Email == email && u.RegisteredAt != null, cancellationToken);
            if (!IsPassword(user, dto.Password))
                throw new BadInputException(WrongSignIn);

            return await StartSessionAsync(user!, cancellationToken);
        }

        public async Task<SignedInDto> ResetPasswordAsync(ResetPasswordDto dto, CancellationToken cancellationToken)
        {
            var email = Normalize(dto.Email);
            CountAttempt(email);
            CheckNewPassword(dto.Password, email);

            var code = dto.Code.Trim().ToLowerInvariant();
            var user = await _context.Users.SingleOrDefaultAsync(u => u.Email == email && u.RegisteredAt != null, cancellationToken);
            if (user is null || !(IsResetCode(user, code) || IsOwnerCode(user, code)))
                throw new BadInputException(WrongReset);

            user.ResetCodeHash = null;
            user.ResetCodeExpiresAt = null;
            await SetPasswordAsync(user, dto.Password, keepSessionId: null, cancellationToken);
            return await StartSessionAsync(user, cancellationToken);
        }

        public async Task<AccountDto> GetAsync(int userId, CancellationToken cancellationToken) =>
            await _context.Users.Where(u => u.Id == userId).Select(u => new AccountDto(u.Email, u.IsOwner)).SingleAsync(cancellationToken);

        public async Task ChangePasswordAsync(int userId, int sessionId, ChangePasswordDto dto, CancellationToken cancellationToken)
        {
            var user = await _context.Users.SingleAsync(u => u.Id == userId, cancellationToken);
            CountAttempt(user.Email);
            if (!IsPassword(user, dto.CurrentPassword))
                throw new BadInputException("The current password is wrong.");

            CheckNewPassword(dto.NewPassword, user.Email);
            await SetPasswordAsync(user, dto.NewPassword, sessionId, cancellationToken);
        }

        public Task SignOutAsync(int sessionId, CancellationToken cancellationToken) =>
            _context.Sessions.Where(s => s.Id == sessionId).ExecuteDeleteAsync(cancellationToken);

        public Task SignOutEverywhereAsync(int userId, CancellationToken cancellationToken) =>
            _context.Sessions.Where(s => s.UserId == userId).ExecuteDeleteAsync(cancellationToken);

        public async Task DeleteAccountAsync(int userId, string password, CancellationToken cancellationToken)
        {
            var user = await _context.Users.SingleAsync(u => u.Id == userId, cancellationToken);
            CountAttempt(user.Email);
            if (!IsPassword(user, password))
                throw new BadInputException("The password is wrong.");

            if (user.IsOwner && await _context.Users.AnyAsync(u => u.RegisteredAt != null && u.Id != userId, cancellationToken))
                throw new BadInputException("Other people have accounts and only you can help them with a forgotten password. Remove them first.");

            await RemoveAsync(userId, cancellationToken);
        }

        // --- for the owner ---

        public async Task<PeopleDto> GetPeopleAsync(CancellationToken cancellationToken)
        {
            var people = await _context.Users
                .Where(u => u.RegisteredAt != null)
                .OrderBy(u => u.RegisteredAt)
                .Select(u => new PersonDto(u.Id, u.Email, u.IsOwner, u.RegisteredAt!.Value, u.Sessions.Max(s => (DateTime?)s.LastUsedAt)))
                .ToListAsync(cancellationToken);

            return new PeopleDto(_options.OpenRegistration ? null : _options.InviteCode, people);
        }

        // Null when there is no such person.
        public async Task<ResetCodeDto?> CreateResetCodeAsync(int personId, CancellationToken cancellationToken)
        {
            var person = await _context.Users.SingleOrDefaultAsync(u => u.Id == personId && u.RegisteredAt != null && !u.IsOwner, cancellationToken);
            if (person is null)
                return null;

            var code = Secrets.NewCode();
            person.ResetCodeHash = Secrets.Hash(code);
            person.ResetCodeExpiresAt = DateTime.UtcNow + ResetCodeLifetime;
            await _context.SaveChangesAsync(cancellationToken);

            return new ResetCodeDto(code, person.ResetCodeExpiresAt.Value);
        }

        public async Task<bool> RemovePersonAsync(int personId, CancellationToken cancellationToken) =>
            await _context.Users.AnyAsync(u => u.Id == personId && u.RegisteredAt != null && !u.IsOwner, cancellationToken)
            && await RemoveAsync(personId, cancellationToken);

        // --- the parts ---

        private async Task<SignedInDto> StartSessionAsync(User user, CancellationToken cancellationToken)
        {
            var now = DateTime.UtcNow;
            await _context.Sessions.Where(s => s.UserId == user.Id && s.ExpiresAt < now).ExecuteDeleteAsync(cancellationToken);

            var token = Secrets.NewToken();
            _context.Sessions.Add(new Session
            {
                UserId = user.Id,
                TokenHash = Secrets.Hash(token),
                CreatedAt = now,
                LastUsedAt = now,
                ExpiresAt = now + SessionAuthenticationHandler.Lifetime
            });
            await _context.SaveChangesAsync(cancellationToken);

            return new SignedInDto(token, new AccountDto(user.Email, user.IsOwner));
        }

        // A new password signs out every other device: that is how a lost phone is dealt with.
        private async Task SetPasswordAsync(User user, string password, int? keepSessionId, CancellationToken cancellationToken)
        {
            user.PasswordHash = _passwordHasher.HashPassword(user, password);
            await _context.SaveChangesAsync(cancellationToken);
            await _context.Sessions.Where(s => s.UserId == user.Id && s.Id != keepSessionId).ExecuteDeleteAsync(cancellationToken);
        }

        // Days, entries, goals, sessions and counts go with the person (cascades in the database).
        private async Task<bool> RemoveAsync(int userId, CancellationToken cancellationToken) =>
            await _context.Users.Where(u => u.Id == userId).ExecuteDeleteAsync(cancellationToken) > 0;

        private void CheckInvite(string? given)
        {
            if (_options.OpenRegistration)
                return;

            if (string.IsNullOrWhiteSpace(_options.InviteCode))
                throw new BadInputException("New accounts are closed at the moment.");

            if (!Secrets.AreEqual(_options.InviteCode.Trim(), given?.Trim() ?? ""))
                throw new BadInputException("This invite code is not right. Ask the person who invited you.");
        }

        private static void CheckNewPassword(string password, string email)
        {
            if (PasswordRules.Check(password, email) is { } problem)
                throw new BadInputException(problem);
        }

        private static void CountAttempt(string email)
        {
            using var attempt = AttemptsPerEmail.AttemptAcquire(email);
            if (!attempt.IsAcquired)
                throw new TooManyAttemptsException("Too many tries for this e-mail. Wait 15 minutes and try again.");
        }

        private bool IsPassword(User? user, string password)
        {
            var hash = user?.PasswordHash ?? (_nobodysHash ??= _passwordHasher.HashPassword(new User(), Secrets.NewToken()));
            return _passwordHasher.VerifyHashedPassword(user ?? new User(), hash, password) != PasswordVerificationResult.Failed && user is not null;
        }

        private static bool IsResetCode(User user, string code) =>
            user.ResetCodeHash is not null && user.ResetCodeExpiresAt > DateTime.UtcNow
            && user.ResetCodeHash.AsSpan().SequenceEqual(Secrets.Hash(code));

        private bool IsOwnerCode(User user, string code) =>
            user.IsOwner && !string.IsNullOrWhiteSpace(_options.OwnerResetCode)
            && Secrets.AreEqual(_options.OwnerResetCode.Trim().ToLowerInvariant(), code);

        private static string Normalize(string email) => email.Trim().ToLowerInvariant();
    }
}
