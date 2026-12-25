namespace EzFit.Options
{
    public class GeminiOptions
    {
        public const string SectionName = "Gemini";

        public string? ApiKey { get; set; }
        public string Model { get; set; } = "gemini-3.5-flash-lite";

        // Changed only to try the app against a stand-in that answers like Gemini.
        public string BaseUrl { get; set; } = "https://generativelanguage.googleapis.com/";
    }
}
