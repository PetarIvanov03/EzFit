using EzFit.Data;
using EzFit.Exceptions;
using EzFit.Options;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EzFit.Services
{
    // Counted in the database, so a restart of the free server does not give a second portion.
    public class AiQuota
    {
        private readonly AppDbContext _context;
        private readonly AiLimitOptions _limits;

        public AiQuota(AppDbContext context, IOptions<AiLimitOptions> limits)
        {
            _context = context;
            _limits = limits.Value;
        }

        public async Task UseOneAsync(int userId, CancellationToken cancellationToken)
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);

            if (await _context.AiUsage.Where(u => u.Date == today).SumAsync(u => u.Count, cancellationToken) >= _limits.TotalPerDay)
                throw new TooManyAttemptsException("The AI has reached its limit for today. Add the entry by hand; it is back tomorrow.");

            // One statement, so ten requests at the same moment count as ten.
            var counted = await _context.Database.ExecuteSqlAsync($"""
                INSERT INTO "AiUsage" ("UserId", "Date", "Count") VALUES ({userId}, {today}, 1)
                ON CONFLICT ("Date", "UserId") DO UPDATE SET "Count" = "AiUsage"."Count" + 1
                WHERE "AiUsage"."Count" < {_limits.PerPersonPerDay}
                """, cancellationToken);

            if (counted == 0)
                throw new TooManyAttemptsException($"You have used the AI {_limits.PerPersonPerDay} times today. Add the entry by hand; it is back tomorrow.");
        }
    }
}
