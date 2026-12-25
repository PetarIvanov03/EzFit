using EzFit.DTOs.Requests;
using EzFit.Repositories.Interfaces;
using EzFit.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EzFit.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [EnableRateLimiting("api")]
    public class ProfileController : ControllerBase
    {
        private readonly IProfileRepository _profileRepository;
        private readonly ICurrentUserProvider _currentUser;

        public ProfileController(IProfileRepository profileRepository, ICurrentUserProvider currentUser)
        {
            _profileRepository = profileRepository;
            _currentUser = currentUser;
        }

        // GET api/profile — 204 until the first goals are saved
        [HttpGet]
        public async Task<ActionResult<ProfileDto>> Get(CancellationToken cancellationToken) =>
            await _profileRepository.GetAsync(_currentUser.UserId, cancellationToken) is { } profile ? profile : NoContent();

        // PUT api/profile
        [HttpPut]
        public async Task<ActionResult<ProfileDto>> Save([FromBody] ProfileDto profile, CancellationToken cancellationToken)
        {
            await _profileRepository.SaveAsync(_currentUser.UserId, profile, cancellationToken);
            return profile;
        }
    }
}
