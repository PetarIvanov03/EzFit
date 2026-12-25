namespace EzFit.Accounts
{
    // Long instead of complicated: no rules about capitals and signs. Only what everybody would try first is refused.
    public static class PasswordRules
    {
        public const int MinLength = 15;
        public const int MaxLength = 200;

        private static readonly string[] WellKnown =
            ["password", "parola", "парола", "qwertyuiop", "asdfghjkl", "zxcvbnm", "qwerty", "1234567890", "123456789", "abcdefgh", "ezfit"];

        // How much has to be left after the well-known parts are taken out.
        private const int MinOwnLength = 8;
        private const int MinDifferentCharacters = 5;

        // What is wrong with the password, or null.
        public static string? Check(string password, string email)
        {
            if (password.Length < MinLength)
                return $"The password needs at least {MinLength} characters. A few random words are easy to remember.";

            var rest = password.ToLowerInvariant();
            foreach (var known in WellKnown.Append(email.Split('@')[0]).Where(k => k.Length > 2))
                rest = rest.Replace(known, "");

            return rest.Length < MinOwnLength || rest.Distinct().Count() < MinDifferentCharacters
                ? "This password is too easy to guess. Try a few random words."
                : null;
        }
    }
}
