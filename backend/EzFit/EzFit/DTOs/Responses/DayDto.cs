namespace EzFit.DTOs.Responses
{
    // Sums and "how much is left" are counted in the frontend (lib/day.ts), in one place.
    public class DayDto
    {
        public DateOnly Date { get; set; }
        public List<EntryDto> Entries { get; set; } = new();
    }
}
