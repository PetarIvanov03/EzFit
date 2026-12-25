using EzFit.DTOs.Ai;
using EzFit.Entities;
using EzFit.Services.Mappers;

namespace EzFit.Tests
{
    // What the AI answers is input like any other: it can be wrong, too big or from the wrong year.
    public class AiDraftMapperTests
    {
        private static readonly DateTime Now = new(2026, 12, 25, 13, 5, 0);

        private static AiExtractionResult Meal(decimal? kcal = 310, string? occurredAt = null, decimal? confidence = 0.9m) =>
            new() { Type = EntryType.Meal, Title = "Eggs", FoodKcal = kcal, OccurredAt = occurredAt, Confidence = confidence };

        [Fact]
        public void Numbers_are_rounded_and_a_sure_answer_needs_no_second_look()
        {
            var draft = AiDraftMapper.ToDraft(Meal(kcal: 310.5m), Now);
            Assert.Equal(311, draft.FoodKcal);
            Assert.False(draft.NeedsReview);
        }

        [Theory]
        [InlineData(null, "2026-12-25", null)]
        [InlineData("2026-12-24T18:00", "2026-12-24", "18:00")]
        [InlineData("2026-12-25T12:40:00Z", "2026-12-25", "12:40")]
        [InlineData("2026-12-24", "2026-12-24", null)]
        public void The_time_is_what_the_clock_showed(string? occurredAt, string date, string? time)
        {
            var draft = AiDraftMapper.ToDraft(Meal(occurredAt: occurredAt), Now);
            Assert.Equal(DateOnly.Parse(date), draft.Date);
            Assert.Equal(time is null ? null : TimeOnly.Parse(time), draft.Time);
            Assert.False(draft.NeedsReview);
        }

        [Theory]
        [InlineData("2062-12-25T08:00")]
        [InlineData("last week")]
        public void An_impossible_date_becomes_today_and_is_marked(string occurredAt)
        {
            var draft = AiDraftMapper.ToDraft(Meal(occurredAt: occurredAt), Now);
            Assert.Equal(new DateOnly(2026, 12, 25), draft.Date);
            Assert.True(draft.NeedsReview);
        }

        [Fact]
        public void What_does_not_add_up_is_marked()
        {
            Assert.True(AiDraftMapper.ToDraft(Meal(confidence: 0.3m), Now).NeedsReview);
            Assert.True(AiDraftMapper.ToDraft(Meal(kcal: null), Now).NeedsReview);

            var tooMany = AiDraftMapper.ToDraft(Meal(kcal: 99999), Now);
            Assert.Null(tooMany.FoodKcal);
            Assert.True(tooMany.NeedsReview);

            // 240 kcal of macros in a meal of 2,900
            var misread = Meal(kcal: 2900);
            (misread.Protein, misread.Carbs, misread.Fats) = (20, 20, 9);
            Assert.True(AiDraftMapper.ToDraft(misread, Now).NeedsReview);
        }
    }
}
