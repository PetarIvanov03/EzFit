using System.Security.Cryptography;
using System.Text;

namespace EzFit.Accounts
{
    // Random tokens and codes, and the hash that is stored instead of them. They are long and random,
    // so a plain SHA-256 is enough; passwords are not, and go through PasswordHasher.
    public static class Secrets
    {
        // Without letters and digits that look alike.
        private const string CodeAlphabet = "abcdefghjkmnpqrstuvwxyz23456789";

        public static string NewToken() => Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));

        // Read out over the phone: "k7fm-2xwq-9rtd-hn4e", 79 bits.
        public static string NewCode() =>
            string.Join('-', Enumerable.Range(0, 4).Select(_ => RandomNumberGenerator.GetString(CodeAlphabet, 4)));

        public static byte[] Hash(string secret) => SHA256.HashData(Encoding.UTF8.GetBytes(secret));

        public static bool AreEqual(string expected, string given) =>
            CryptographicOperations.FixedTimeEquals(Hash(expected), Hash(given));
    }
}
