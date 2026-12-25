using EzFit.DTOs.Requests;
using EzFit.DTOs.Responses;

namespace EzFit.Services.Interfaces
{
    public interface IEntryService
    {
        Task<List<EntryDto>> AddAsync(int userId, IReadOnlyList<NewEntryDto> entries, CancellationToken cancellationToken = default);

        // Null when there is no such entry, or it is somebody else's.
        Task<EntryDto?> UpdateAsync(int userId, int id, UpdateEntryDto entry, CancellationToken cancellationToken = default);
        Task<bool> DeleteAsync(int userId, int id, CancellationToken cancellationToken = default);
    }
}
