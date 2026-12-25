namespace EzFit.Entities
{
    // One signed-in device. The token itself is only on that device; here is its hash, so a copy of
    // the database signs nobody in.
    public class Session
    {
        public int Id { get; set; }

        public int UserId { get; set; }
        public User User { get; set; } = null!;

        public byte[] TokenHash { get; set; } = [];
        public DateTime CreatedAt { get; set; }
        public DateTime LastUsedAt { get; set; }
        public DateTime ExpiresAt { get; set; }
    }
}
