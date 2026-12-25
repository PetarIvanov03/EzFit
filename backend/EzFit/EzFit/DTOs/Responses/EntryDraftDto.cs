namespace EzFit.DTOs.Responses
{
    // What the AI understood. Nothing is saved until the person has looked at it.
    public class EntryDraftDto : EntryData
    {
        public DateOnly Date { get; set; }
        public bool NeedsReview { get; set; }
    }
}
