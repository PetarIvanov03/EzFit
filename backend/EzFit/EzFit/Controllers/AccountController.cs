using EzFit.Accounts;
using EzFit.DTOs.Requests;
using EzFit.DTOs.Responses;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EzFit.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [EnableRateLimiting("api")]
    public class AccountController : ControllerBase
    {
        private readonly AccountService _accounts;

        public AccountController(AccountService accounts)
        {
            _accounts = accounts;
        }

        // GET api/account
        [HttpGet]
        public Task<AccountDto> Get(CancellationToken cancellationToken) => _accounts.GetAsync(User.GetUserId(), cancellationToken);

        // POST api/account/password
        [HttpPost("password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto, CancellationToken cancellationToken)
        {
            await _accounts.ChangePasswordAsync(User.GetUserId(), User.GetSessionId(), dto, cancellationToken);
            return NoContent();
        }

        // POST api/account/sign-out
        [HttpPost("sign-out")]
        public async Task<IActionResult> SignOutHere(CancellationToken cancellationToken)
        {
            await _accounts.SignOutAsync(User.GetSessionId(), cancellationToken);
            return NoContent();
        }

        // POST api/account/sign-out-everywhere
        [HttpPost("sign-out-everywhere")]
        public async Task<IActionResult> SignOutEverywhere(CancellationToken cancellationToken)
        {
            await _accounts.SignOutEverywhereAsync(User.GetUserId(), cancellationToken);
            return NoContent();
        }

        // POST api/account/delete — asks for the password once more
        [HttpPost("delete")]
        public async Task<IActionResult> Delete([FromBody] DeleteAccountDto dto, CancellationToken cancellationToken)
        {
            await _accounts.DeleteAccountAsync(User.GetUserId(), dto.Password, cancellationToken);
            return NoContent();
        }
    }
}
