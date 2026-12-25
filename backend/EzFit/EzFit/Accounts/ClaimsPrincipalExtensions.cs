using System.Globalization;
using System.Security.Claims;

namespace EzFit.Accounts
{
    public static class ClaimsPrincipalExtensions
    {
        // Throws when nobody is signed in, which the authorization has already ruled out.
        public static int GetUserId(this ClaimsPrincipal user) => ReadNumber(user, ClaimTypes.NameIdentifier);

        public static int GetSessionId(this ClaimsPrincipal user) => ReadNumber(user, SessionAuthenticationHandler.SessionIdClaim);

        private static int ReadNumber(ClaimsPrincipal user, string claim) =>
            int.Parse(user.FindFirstValue(claim) ?? throw new InvalidOperationException("Nobody is signed in."), CultureInfo.InvariantCulture);
    }
}
