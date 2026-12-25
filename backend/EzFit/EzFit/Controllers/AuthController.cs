using EzFit.Accounts;
using EzFit.DTOs.Requests;
using EzFit.DTOs.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EzFit.Controllers
{
    // The only endpoints for somebody who is not signed in.
    [ApiController]
    [Route("api/[controller]")]
    [AllowAnonymous]
    [EnableRateLimiting("signIn")]
    public class AuthController : ControllerBase
    {
        private readonly AccountService _accounts;

        public AuthController(AccountService accounts)
        {
            _accounts = accounts;
        }

        // GET api/auth/options
        [HttpGet("options")]
        [EnableRateLimiting("api")]
        public SignUpOptionsDto GetOptions() => _accounts.GetSignUpOptions();

        // POST api/auth/register
        [HttpPost("register")]
        public Task<SignedInDto> Register([FromBody] RegisterDto dto, CancellationToken cancellationToken) =>
            _accounts.RegisterAsync(dto, cancellationToken);

        // POST api/auth/sign-in
        [HttpPost("sign-in")]
        public Task<SignedInDto> SignIn([FromBody] SignInDto dto, CancellationToken cancellationToken) =>
            _accounts.SignInAsync(dto, cancellationToken);

        // POST api/auth/reset
        [HttpPost("reset")]
        public Task<SignedInDto> ResetPassword([FromBody] ResetPasswordDto dto, CancellationToken cancellationToken) =>
            _accounts.ResetPasswordAsync(dto, cancellationToken);
    }
}
