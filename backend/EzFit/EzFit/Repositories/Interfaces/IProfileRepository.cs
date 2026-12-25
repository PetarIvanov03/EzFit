using EzFit.DTOs.Requests;

namespace EzFit.Repositories.Interfaces
{
    public interface IProfileRepository
    {
        Task<ProfileDto?> GetAsync(int userId, CancellationToken cancellationToken = default);
        Task SaveAsync(int userId, ProfileDto profile, CancellationToken cancellationToken = default);
    }
}
