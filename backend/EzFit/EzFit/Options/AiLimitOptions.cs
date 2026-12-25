namespace EzFit.Options
{
    // The AI has a free daily quota for the whole app. Without a limit for each person the first
    // eager one would use it up for everybody.
    public class AiLimitOptions
    {
        public const string SectionName = "AiLimits";

        public int PerPersonPerDay { get; set; } = 40;
        public int TotalPerDay { get; set; } = 400;
    }
}
