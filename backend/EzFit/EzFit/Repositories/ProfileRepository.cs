using EzFit.Data;
using EzFit.DTOs.Requests;
using EzFit.Entities;
using EzFit.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EzFit.Repositories
{
    public class ProfileRepository : IProfileRepository
    {
        private readonly AppDbContext _context;

        public ProfileRepository(AppDbContext context)
        {
            _context = context;
        }

        public Task<ProfileDto?> GetAsync(int userId, CancellationToken cancellationToken = default) =>
            _context.UserProfiles
                .Where(p => p.UserId == userId)
                .Select(p => new ProfileDto
                {
                    KcalTarget = p.KcalTarget,
                    ProteinTarget = p.ProteinTarget,
                    CarbsTarget = p.CarbsTarget,
                    FatsTarget = p.FatsTarget,
                    Age = p.Age,
                    WeightKg = p.WeightKg,
                    HeightCm = p.HeightCm,
                    Gender = p.Gender
                })
                .SingleOrDefaultAsync(cancellationToken);

        public async Task SaveAsync(int userId, ProfileDto profile, CancellationToken cancellationToken = default)
        {
            var saved = await _context.UserProfiles.SingleOrDefaultAsync(p => p.UserId == userId, cancellationToken);
            if (saved is null)
            {
                saved = new UserProfile { UserId = userId };
                _context.UserProfiles.Add(saved);
            }

            saved.KcalTarget = profile.KcalTarget!.Value;
            saved.ProteinTarget = profile.ProteinTarget!.Value;
            saved.CarbsTarget = profile.CarbsTarget!.Value;
            saved.FatsTarget = profile.FatsTarget!.Value;
            saved.Age = profile.Age;
            saved.WeightKg = profile.WeightKg;
            saved.HeightCm = profile.HeightCm;
            saved.Gender = profile.Gender;

            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
