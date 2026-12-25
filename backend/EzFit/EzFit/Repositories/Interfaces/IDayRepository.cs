using EzFit.DTOs.Responses;

namespace EzFit.Repositories.Interfaces
{
    public interface IDayRepository
    {
        Task<DayDto> GetAsync(int userId, DateOnly date, CancellationToken cancellationToken = default);

        // The newest days that have something in them, newest first. "before" reads the next page.
        Task<List<DayDto>> GetRecentAsync(int userId, int count, DateOnly? before, CancellationToken cancellationToken = default);

        Task<int> GetOrCreateIdAsync(int userId, DateOnly date, CancellationToken cancellationToken = default);
    }
}
