using EzFit.Data;
using EzFit.DTOs.Responses;
using EzFit.Repositories.Interfaces;
using EzFit.Services.Mappers;
using Microsoft.EntityFrameworkCore;

namespace EzFit.Repositories
{
    public class DayRepository : IDayRepository
    {
        private readonly AppDbContext _context;

        public DayRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<DayDto> GetAsync(int userId, DateOnly date, CancellationToken cancellationToken = default)
        {
            var entries = await _context.Entries
                .Where(e => e.Day.UserId == userId && e.Day.Date == date)
                .OrderBy(e => e.Id)
                .Select(EntryMapper.ToDto)
                .ToListAsync(cancellationToken);

            return new DayDto { Date = date, Entries = entries };
        }

        public async Task<List<DayDto>> GetRecentAsync(int userId, int count, DateOnly? before, CancellationToken cancellationToken = default)
        {
            var dates = await _context.Days
                .Where(d => d.UserId == userId && (before == null || d.Date < before) && d.Entries.Any())
                .OrderByDescending(d => d.Date)
                .Select(d => d.Date)
                .Take(count)
                .ToListAsync(cancellationToken);

            if (dates.Count == 0)
                return [];

            var oldest = dates[^1];
            var newest = dates[0];
            var entries = await _context.Entries
                .Where(e => e.Day.UserId == userId && e.Day.Date >= oldest && e.Day.Date <= newest)
                .OrderBy(e => e.Id)
                .Select(EntryMapper.ToDto)
                .ToListAsync(cancellationToken);

            var byDate = entries.ToLookup(e => e.Date);
            return dates.Select(date => new DayDto { Date = date, Entries = byDate[date].ToList() }).ToList();
        }

        public async Task<int> GetOrCreateIdAsync(int userId, DateOnly date, CancellationToken cancellationToken = default)
        {
            // Two entries can open the same new day at the same moment, so Postgres decides.
            await _context.Database.ExecuteSqlAsync(
                $"""INSERT INTO "Days" ("UserId", "Date") VALUES ({userId}, {date}) ON CONFLICT ("UserId", "Date") DO NOTHING""",
                cancellationToken);

            return await _context.Days
                .Where(d => d.UserId == userId && d.Date == date)
                .Select(d => d.Id)
                .SingleAsync(cancellationToken);
        }
    }
}
