namespace EzFit.Entities
{
    // Daily goals. The body data is only for the suggestion on the goals screen and can stay empty.
    public class UserProfile
    {
        public int UserId { get; set; } // PK = FK (1:1)
        public User User { get; set; } = null!;

        public int KcalTarget { get; set; }
        public int ProteinTarget { get; set; }
        public int CarbsTarget { get; set; }
        public int FatsTarget { get; set; }

        public int? Age { get; set; }
        public decimal? WeightKg { get; set; }
        public decimal? HeightCm { get; set; }
        public string? Gender { get; set; }
    }
}
