using EzFit.DTOs.Ai;

namespace EzFit.Services.Interfaces
{
    public interface IAiService
    {
        // localNow is the clock on the person's phone: "an hour ago" and "yesterday" are counted from it.
        Task<List<AiExtractionResult>> ExtractAsync(string? message, IReadOnlyList<AiImage> images, DateTime localNow, CancellationToken cancellationToken = default);
    }
}
