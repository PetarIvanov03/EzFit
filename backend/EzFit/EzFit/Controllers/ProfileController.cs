using EzFit.Accounts;
using EzFit.DTOs.Requests;
using EzFit.Repositories.Interfaces;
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

        public ProfileController(IProfileRepository profileRepository)
        {
            _profileRepository = profileRepository;
        }

        // GET api/profile — 204 until the first goals are saved
        [HttpGet]
        public async Task<ActionResult<ProfileDto>> Get(CancellationToken cancellationToken) =>
            await _profileRepository.GetAsync(User.GetUserId(), cancellationToken) is { } profile ? profile : NoContent();

        // PUT api/profile
        [HttpPut]
        public async Task<ActionResult<ProfileDto>> Save([FromBody] ProfileDto profile, CancellationToken cancellationToken)
        {
            await _profileRepository.SaveAsync(User.GetUserId(), profile, cancellationToken);
            return profile;
        }
    }
}
