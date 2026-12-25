using EzFit.DTOs.Responses;
using EzFit.Entities;

namespace EzFit.Repositories.Interfaces
{
    // Every method takes the person: somebody else's entry looks exactly like one that does not exist.
    public interface IEntryRepository
    {
        // All or nothing, together with deleting the old sleep of the given days.
        // False when one of the client ids is already saved.
        Task<bool> TryAddAsync(IReadOnlyCollection<Entry> entries, IReadOnlyCollection<int> clearSleepOfDays, CancellationToken cancellationToken = default);

        Task<Entry?> FindAsync(int userId, int id, CancellationToken cancellationToken = default);
        Task SaveAsync(CancellationToken cancellationToken = default);
        Task<bool> DeleteAsync(int userId, int id, CancellationToken cancellationToken = default);

        Task<EntryDto?> GetAsync(int userId, int id, CancellationToken cancellationToken = default);
        Task<Dictionary<Guid, EntryDto>> GetByClientIdsAsync(int userId, IReadOnlyCollection<Guid> clientIds, CancellationToken cancellationToken = default);
    }
}
