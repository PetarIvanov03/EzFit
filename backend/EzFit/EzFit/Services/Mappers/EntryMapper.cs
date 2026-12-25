using System.Linq.Expressions;
using EzFit.DTOs;
using EzFit.DTOs.Responses;
using EzFit.Entities;

namespace EzFit.Services.Mappers
{
    public static class EntryMapper
    {
        // An expression, so that Postgres sends only these columns.
        public static readonly Expression<Func<Entry, EntryDto>> ToDto = e => new EntryDto
        {
            Id = e.Id,
            Date = e.Day.Date,
            CreatedAt = e.CreatedAt,
            Type = e.Type,
            Title = e.Title,
            Time = e.Time,

            FoodKcal = e.NutritionData == null ? null : e.NutritionData.Kcal,
            Protein = e.NutritionData == null ? null : e.NutritionData.Protein,
            Fats = e.NutritionData == null ? null : e.NutritionData.Fats,
            Carbs = e.NutritionData == null ? null : e.NutritionData.Carbs,

            ActivityKcal = e.ActivityData == null ? null : e.ActivityData.Kcal,
            DurationMin = e.ActivityData == null ? null : e.ActivityData.DurationMin,
            DistanceKm = e.ActivityData == null ? null : e.ActivityData.DistanceKm,
            AvgHr = e.ActivityData == null ? null : e.ActivityData.AvgHr,
            MaxHr = e.ActivityData == null ? null : e.ActivityData.MaxHr,
            ElevationM = e.ActivityData == null ? null : e.ActivityData.ElevationM,
            Steps = e.ActivityData == null ? null : e.ActivityData.Steps,

            TotalSleepMin = e.SleepData == null ? null : e.SleepData.TotalMin,
            DeepMin = e.SleepData == null ? null : e.SleepData.DeepMin,
            RemMin = e.SleepData == null ? null : e.SleepData.RemMin,
            LightMin = e.SleepData == null ? null : e.SleepData.LightMin,
            SleepScore = e.SleepData == null ? null : e.SleepData.Score
        };

        // Writes what the person sent over an entry, new or existing.
        public static void Apply(EntryData data, Entry entry)
        {
            entry.Type = data.Type!.Value;
            entry.Title = string.IsNullOrWhiteSpace(data.Title) ? null : data.Title.Trim();
            entry.Time = data.Time;

            switch (entry.Type)
            {
                case EntryType.Meal:
                    entry.NutritionData ??= new NutritionData();
                    entry.NutritionData.Kcal = data.FoodKcal ?? 0;
                    entry.NutritionData.Protein = data.Protein ?? 0;
                    entry.NutritionData.Fats = data.Fats ?? 0;
                    entry.NutritionData.Carbs = data.Carbs ?? 0;
                    break;

                case EntryType.Activity:
                    entry.ActivityData ??= new ActivityData();
                    entry.ActivityData.Kcal = data.ActivityKcal ?? 0;
                    entry.ActivityData.DurationMin = data.DurationMin ?? 0;
                    entry.ActivityData.DistanceKm = data.DistanceKm;
                    entry.ActivityData.AvgHr = data.AvgHr;
                    entry.ActivityData.MaxHr = data.MaxHr;
                    entry.ActivityData.ElevationM = data.ElevationM;
                    entry.ActivityData.Steps = data.Steps;
                    break;

                case EntryType.Sleep:
                    entry.SleepData ??= new SleepData();
                    entry.SleepData.TotalMin = data.TotalSleepMin ?? 0;
                    entry.SleepData.DeepMin = data.DeepMin;
                    entry.SleepData.RemMin = data.RemMin;
                    entry.SleepData.LightMin = data.LightMin;
                    entry.SleepData.Score = data.SleepScore;
                    break;
            }
        }
    }
}
