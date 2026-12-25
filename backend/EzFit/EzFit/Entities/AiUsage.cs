namespace EzFit.Entities
{
    // How many times a person used the AI on one day (UTC). Only the count, never what was sent.
    public class AiUsage
    {
        public int UserId { get; set; }
        public User User { get; set; } = null!;

        public DateOnly Date { get; set; }
        public int Count { get; set; }
    }
}
