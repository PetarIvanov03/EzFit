namespace EzFit.DTOs.Responses
{
    public class LogResultDto
    {
        public List<EntryDraftDto> Drafts { get; set; } = new();
        public List<string> RejectionReasons { get; set; } = new();
    }
}
