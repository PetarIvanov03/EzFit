using System.Globalization;
using EzFit.DTOs.Ai;
using EzFit.DTOs.Responses;
using EzFit.Entities;

namespace EzFit.Services.Mappers
{
    // Turns the AI's answer into a draft with sensible values. The answer is input from a stranger:
    // what does not fit is left out and the draft is marked for a second look.
    public static class AiDraftMapper
    {
        private const decimal LowConfidence = 0.6m;
        private const int MaxTitleLength = 200;

        public static EntryDraftDto ToDraft(AiExtractionResult result, DateTime localNow)
        {
            var needsReview = result.NeedsReview || result.Confidence < LowConfidence;
            var (date, time) = ReadMoment(result.OccurredAt, localNow, ref needsReview);

            var draft = new EntryDraftDto
            {
                Type = result.Type,
                Title = result.Title is { Length: > MaxTitleLength } ? result.Title[..MaxTitleLength] : result.Title,
                Date = date,
                Time = time
            };

            switch (result.Type)
            {
                case EntryType.Meal:
                    draft.FoodKcal = Whole(result.FoodKcal, 0, 10000, ref needsReview);
                    draft.Protein = Tenths(result.Protein, 1000, ref needsReview);
                    draft.Fats = Tenths(result.Fats, 1000, ref needsReview);
                    draft.Carbs = Tenths(result.Carbs, 1000, ref needsReview);
                    needsReview |= draft.FoodKcal is null || !MacrosFit(draft);
                    break;

                case EntryType.Activity:
                    draft.ActivityKcal = Whole(result.ActivityKcal, 0, 10000, ref needsReview);
                    draft.DurationMin = Whole(result.DurationMin, 0, 1440, ref needsReview);
                    draft.DistanceKm = Tenths(result.DistanceKm, 1000, ref needsReview, digits: 2);
                    draft.AvgHr = Whole(result.AvgHr, 20, 260, ref needsReview);
                    draft.MaxHr = Whole(result.MaxHr, 20, 260, ref needsReview);
                    draft.ElevationM = Tenths(result.ElevationM, 10000, ref needsReview);
                    draft.Steps = Whole(result.Steps, 0, 200000, ref needsReview);
                    needsReview |= draft.ActivityKcal is null && draft.DurationMin is null;
                    break;

                case EntryType.Sleep:
                    draft.TotalSleepMin = Whole(result.TotalSleepMin, 1, 1440, ref needsReview);
                    draft.DeepMin = Whole(result.DeepMin, 0, 1440, ref needsReview);
                    draft.RemMin = Whole(result.RemMin, 0, 1440, ref needsReview);
                    draft.LightMin = Whole(result.LightMin, 0, 1440, ref needsReview);
                    draft.SleepScore = Whole(result.SleepScore, 0, 100, ref needsReview);
                    needsReview |= draft.TotalSleepMin is null;
                    break;
            }

            draft.NeedsReview = needsReview;
            return draft;
        }

        // Only what the clock showed is read; a time zone after it is ignored, because the AI was asked for local time.
        private static (DateOnly Date, TimeOnly? Time) ReadMoment(string? occurredAt, DateTime localNow, ref bool needsReview)
        {
            var today = DateOnly.FromDateTime(localNow);
            if (string.IsNullOrWhiteSpace(occurredAt))
                return (today, null);

            var text = occurredAt.Trim();
            if (text.Length < 10 || !DateOnly.TryParseExact(text[..10], "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
            {
                needsReview = true;
                return (today, null);
            }

            // Nothing is logged for the future, and an old date is more often a misread year.
            if (date > today)
            {
                needsReview = true;
                date = today;
            }
            else if (date < today.AddDays(-60))
            {
                needsReview = true;
            }

            TimeOnly? time = text.Length >= 16 && TimeOnly.TryParseExact(text[11..16], "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed)
                ? parsed
                : null;

            return (date, time);
        }

        private static int? Whole(decimal? value, int min, int max, ref bool needsReview)
        {
            if (value is null)
                return null;

            var rounded = Math.Round(value.Value, MidpointRounding.AwayFromZero);
            if (rounded >= min && rounded <= max)
                return (int)rounded;

            needsReview = true;
            return null;
        }

        private static decimal? Tenths(decimal? value, decimal max, ref bool needsReview, int digits = 1)
        {
            if (value is null)
                return null;

            if (value >= 0 && value <= max)
                return Math.Round(value.Value, digits, MidpointRounding.AwayFromZero);

            needsReview = true;
            return null;
        }

        // 4 kcal in a gram of protein or carbs, 9 in a gram of fat. When the sum is far from the
        // calories, one of the numbers was probably misread.
        private static bool MacrosFit(EntryDraftDto draft)
        {
            if (draft.FoodKcal is not > 100 || draft.Protein is null || draft.Fats is null || draft.Carbs is null)
                return true;

            var fromMacros = 4 * draft.Protein.Value + 4 * draft.Carbs.Value + 9 * draft.Fats.Value;
            return Math.Abs(fromMacros - draft.FoodKcal.Value) <= 0.3m * draft.FoodKcal.Value;
        }
    }
}
