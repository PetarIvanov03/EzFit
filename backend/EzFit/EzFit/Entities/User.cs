namespace EzFit.Entities
{
    public class User
    {
        public int Id { get; set; }

        // Always trimmed and in small letters.
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }

        // Null for the one user from before there were accounts. The first person who registers takes
        // that row over, together with everything already logged.
        public DateTime? RegisteredAt { get; set; }

        // Invites the others and helps with a forgotten password. Exactly one, the first who registered.
        public bool IsOwner { get; set; }

        // One-time code for a forgotten password, given by the owner.
        public byte[]? ResetCodeHash { get; set; }
        public DateTime? ResetCodeExpiresAt { get; set; }

        public UserProfile? Profile { get; set; }
        public ICollection<Day> Days { get; set; } = new List<Day>();
        public ICollection<Session> Sessions { get; set; } = new List<Session>();
    }
}
