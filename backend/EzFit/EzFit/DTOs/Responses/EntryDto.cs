namespace EzFit.DTOs.Responses
{
    public class EntryDto : EntryData
    {
        public int Id { get; set; }
        public DateOnly Date { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
