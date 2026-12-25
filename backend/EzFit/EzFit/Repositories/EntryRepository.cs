using EzFit.Data;
using EzFit.DTOs.Responses;
using EzFit.Entities;
using EzFit.Repositories.Interfaces;
using EzFit.Services.Mappers;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EzFit.Repositories
{
    public class EntryRepository : IEntryRepository
    {
        private readonly AppDbContext _context;

        public EntryRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<bool> TryAddAsync(IReadOnlyCollection<Entry> entries, IReadOnlyCollection<int> clearSleepOfDays, CancellationToken cancellationToken = default)
        {
            var clientIds = entries.Select(e => e.ClientId).ToList();
            _context.Entries.AddRange(entries);

            try
            {
                // After a lost connection the whole transaction runs again, unless it had already gone through.
                await _context.Database.CreateExecutionStrategy().ExecuteInTransactionAsync(
                    async token =>
                    {
                        if (clearSleepOfDays.Count > 0)
                            await _context.Entries
                                .Where(e => e.Type == EntryType.Sleep && clearSleepOfDays.Contains(e.DayId))
                                .ExecuteDeleteAsync(token);

                        await _context.SaveChangesAsync(acceptAllChangesOnSuccess: false, token);
                    },
                    token => _context.Entries.AsNoTracking().AnyAsync(e => clientIds.Contains(e.ClientId), token),
                    cancellationToken);

                _context.ChangeTracker.AcceptAllChanges();
                return true;
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                _context.ChangeTracker.Clear();
                return false;
            }
        }

        public Task<Entry?> FindAsync(int userId, int id, CancellationToken cancellationToken = default) =>
            _context.Entries
                .Include(e => e.NutritionData)
                .Include(e => e.ActivityData)
                .Include(e => e.SleepData)
                .SingleOrDefaultAsync(e => e.Id == id && e.Day.UserId == userId, cancellationToken);

        public Task SaveAsync(CancellationToken cancellationToken = default) => _context.SaveChangesAsync(cancellationToken);

        public async Task<bool> DeleteAsync(int userId, int id, CancellationToken cancellationToken = default) =>
            await _context.Entries
                .Where(e => e.Id == id && e.Day.UserId == userId)
                .ExecuteDeleteAsync(cancellationToken) > 0;

        public Task<EntryDto?> GetAsync(int userId, int id, CancellationToken cancellationToken = default) =>
            _context.Entries
                .Where(e => e.Id == id && e.Day.UserId == userId)
                .Select(EntryMapper.ToDto)
                .SingleOrDefaultAsync(cancellationToken);

        public async Task<Dictionary<Guid, EntryDto>> GetByClientIdsAsync(int userId, IReadOnlyCollection<Guid> clientIds, CancellationToken cancellationToken = default)
        {
            var ids = await _context.Entries
                .Where(e => e.ClientId != null && clientIds.Contains(e.ClientId.Value) && e.Day.UserId == userId)
                .Select(e => new { e.Id, ClientId = e.ClientId!.Value })
                .ToListAsync(cancellationToken);

            var wanted = ids.Select(x => x.Id).ToList();
            var entries = await _context.Entries
                .Where(e => wanted.Contains(e.Id))
                .Select(EntryMapper.ToDto)
                .ToDictionaryAsync(e => e.Id, cancellationToken);

            return ids.ToDictionary(x => x.ClientId, x => entries[x.Id]);
        }
    }
}
