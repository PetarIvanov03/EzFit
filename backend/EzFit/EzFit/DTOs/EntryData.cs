using System.ComponentModel.DataAnnotations;
using EzFit.Entities;

namespace EzFit.DTOs
{
    // The part of an entry that is the same everywhere: what the person sends, what the AI drafts
    // and what goes back to the phone. Only the fields of the entry's own type are filled in.
    public class EntryData : IValidatableObject
    {
        [Required, EnumDataType(typeof(EntryType))]
        public EntryType? Type { get; set; }

        [StringLength(200, ErrorMessage = "The name can be up to 200 characters.")]
        public string? Title { get; set; }

        public TimeOnly? Time { get; set; }

        // Meal
        [Range(0, 10000, ErrorMessage = "Calories must be between 0 and 10,000.")]
        public int? FoodKcal { get; set; }
        [Range(0, 1000, ErrorMessage = "Protein must be between 0 and 1,000 g.")]
        public decimal? Protein { get; set; }
        [Range(0, 1000, ErrorMessage = "Fat must be between 0 and 1,000 g.")]
        public decimal? Fats { get; set; }
        [Range(0, 1000, ErrorMessage = "Carbs must be between 0 and 1,000 g.")]
        public decimal? Carbs { get; set; }

        // Activity
        [Range(0, 10000, ErrorMessage = "Burned calories must be between 0 and 10,000.")]
        public int? ActivityKcal { get; set; }
        [Range(0, 1440, ErrorMessage = "A workout can last up to 24 hours.")]
        public int? DurationMin { get; set; }
        [Range(0, 1000, ErrorMessage = "Distance must be between 0 and 1,000 km.")]
        public decimal? DistanceKm { get; set; }
        [Range(20, 260, ErrorMessage = "Heart rate must be between 20 and 260.")]
        public int? AvgHr { get; set; }
        [Range(20, 260, ErrorMessage = "Heart rate must be between 20 and 260.")]
        public int? MaxHr { get; set; }
        [Range(0, 10000, ErrorMessage = "Elevation must be between 0 and 10,000 m.")]
        public decimal? ElevationM { get; set; }
        [Range(0, 200000, ErrorMessage = "Steps must be between 0 and 200,000.")]
        public int? Steps { get; set; }

        // Sleep
        [Range(1, 1440, ErrorMessage = "Sleep must be between 1 minute and 24 hours.")]
        public int? TotalSleepMin { get; set; }
        [Range(0, 1440, ErrorMessage = "Deep sleep can be up to 24 hours.")]
        public int? DeepMin { get; set; }
        [Range(0, 1440, ErrorMessage = "REM sleep can be up to 24 hours.")]
        public int? RemMin { get; set; }
        [Range(0, 1440, ErrorMessage = "Light sleep can be up to 24 hours.")]
        public int? LightMin { get; set; }
        [Range(0, 100, ErrorMessage = "The sleep score must be between 0 and 100.")]
        public int? SleepScore { get; set; }

        public virtual IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            var missing = Type switch
            {
                EntryType.Meal when FoodKcal is null => "Write the calories of the meal.",
                EntryType.Activity when DurationMin is null && ActivityKcal is null => "Write how long the workout was or the calories burned.",
                EntryType.Sleep when TotalSleepMin is null => "Write how long you slept.",
                EntryType.Note when string.IsNullOrWhiteSpace(Title) => "Write the note.",
                _ => null
            };

            if (missing is not null)
                yield return new ValidationResult(missing);
        }

        // Phones ahead of UTC reach tomorrow up to 14 hours before the server does.
        protected static ValidationResult? CheckDate(DateOnly? date)
        {
            var lastDay = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1);

            return date < new DateOnly(2000, 1, 1) || date > lastDay
                ? new ValidationResult("The date must be today or earlier.")
                : null;
        }
    }
}
