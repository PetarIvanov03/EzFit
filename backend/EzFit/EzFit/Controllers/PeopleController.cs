using EzFit.Accounts;
using EzFit.DTOs.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EzFit.Controllers
{
    // Only for the owner of the app: who has an account, help with a forgotten password, removing somebody.
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = SessionAuthenticationHandler.OwnerRole)]
    [EnableRateLimiting("api")]
    public class PeopleController : ControllerBase
    {
        private readonly AccountService _accounts;

        public PeopleController(AccountService accounts)
        {
            _accounts = accounts;
        }

        // GET api/people
        [HttpGet]
        public Task<PeopleDto> Get(CancellationToken cancellationToken) => _accounts.GetPeopleAsync(cancellationToken);

        // POST api/people/5/reset-code
        [HttpPost("{id:int}/reset-code")]
        public async Task<ActionResult<ResetCodeDto>> CreateResetCode(int id, CancellationToken cancellationToken) =>
            await _accounts.CreateResetCodeAsync(id, cancellationToken) is { } code ? code : NotFound();

        // DELETE api/people/5
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Remove(int id, CancellationToken cancellationToken) =>
            await _accounts.RemovePersonAsync(id, cancellationToken) ? NoContent() : NotFound();
    }
}
