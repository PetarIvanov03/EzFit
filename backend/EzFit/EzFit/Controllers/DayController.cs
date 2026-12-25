using EzFit.Accounts;
using EzFit.DTOs.Responses;
using EzFit.Repositories.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EzFit.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [EnableRateLimiting("api")]
    public class DayController : ControllerBase
    {
        private const int MaxDays = 60;

        private readonly IDayRepository _dayRepository;

        public DayController(IDayRepository dayRepository)
        {
            _dayRepository = dayRepository;
        }

        // GET api/day?date=2026-08-09
        [HttpGet]
        public async Task<ActionResult<DayDto>> GetDay([FromQuery] DateOnly date, CancellationToken cancellationToken) =>
            await _dayRepository.GetAsync(User.GetUserId(), date, cancellationToken);

        // GET api/day/list?count=30&before=2026-08-09
        [HttpGet("list")]
        public async Task<ActionResult<List<DayDto>>> GetRecentDays(
            [FromQuery] DateOnly? before,
            CancellationToken cancellationToken,
            [FromQuery] int count = 30) =>
            await _dayRepository.GetRecentAsync(User.GetUserId(), Math.Clamp(count, 1, MaxDays), before, cancellationToken);
    }
}
