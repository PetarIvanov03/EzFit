using EzFit.Entities;

namespace EzFit.DTOs.Ai
{
    // One tool call as the AI sent it. Nothing here is checked yet: see AiDraftMapper.
    public class AiExtractionResult
    {
        // Null when the AI refused; RejectionReason says why.
        public EntryType? Type { get; set; }
        public string? RejectionReason { get; set; }

        public decimal? Confidence { get; set; }
        public bool NeedsReview { get; set; }

        public string? Title { get; set; }
        public string? OccurredAt { get; set; }

        // Meal
        public decimal? FoodKcal { get; set; }
        public decimal? Protein { get; set; }
        public decimal? Fats { get; set; }
        public decimal? Carbs { get; set; }

        // Activity
        public decimal? ActivityKcal { get; set; }
        public decimal? DurationMin { get; set; }
        public decimal? DistanceKm { get; set; }
        public decimal? AvgHr { get; set; }
        public decimal? MaxHr { get; set; }
        public decimal? ElevationM { get; set; }
        public decimal? Steps { get; set; }

        // Sleep
        public decimal? TotalSleepMin { get; set; }
        public decimal? DeepMin { get; set; }
        public decimal? RemMin { get; set; }
        public decimal? LightMin { get; set; }
        public decimal? SleepScore { get; set; }
    }
}
