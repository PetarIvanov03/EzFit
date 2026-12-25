namespace EzFit.Options
{
    // The frontend shrinks photos and cuts long screenshots into parts (lib/image.ts), so what
    // arrives is small. The server never decodes them, it only counts, weighs and passes them on.
    public class UploadsOptions
    {
        public const string SectionName = "Uploads";

        public int MaxFiles { get; set; } = 20;
        public long MaxFileBytes { get; set; } = 3_000_000;
        public long MaxTotalBytes { get; set; } = 14_000_000;
    }
}
