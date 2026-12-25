namespace EzFit.Entities
{
    public class Entry
    {
        public int Id { get; set; }

        public int DayId { get; set; }
        public Day Day { get; set; } = null!;

        // Made on the phone, so that sending the same entry twice saves it once.
        // Null for entries from the first version.
        public Guid? ClientId { get; set; }

        public EntryType Type { get; set; }
        public string? Title { get; set; }

        // What the person's own clock showed; the date is the day's. There are no time zones
        // here on purpose: lunch at 13:00 stays at 13:00 wherever it is read.
        public TimeOnly? Time { get; set; }
        public DateTime CreatedAt { get; set; }

        // 1:1 extensions — only one of them is populated, based on Type
        public NutritionData? NutritionData { get; set; }
        public ActivityData? ActivityData { get; set; }
        public SleepData? SleepData { get; set; }
    }
}
