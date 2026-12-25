using System.ComponentModel.DataAnnotations;
using System.Globalization;
using EzFit.Accounts;
using EzFit.DTOs.Ai;
using EzFit.DTOs.Responses;
using EzFit.Exceptions;
using EzFit.Options;
using EzFit.Services;
using EzFit.Services.Interfaces;
using EzFit.Services.Mappers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;

namespace EzFit.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [EnableRateLimiting("log")]
    public class LogController : ControllerBase
    {
        // Photos wait on disk and are read into memory only here, a few requests at a time.
        private static readonly SemaphoreSlim AiSlots = new(4);

        private readonly IAiService _aiService;
        private readonly AiQuota _quota;
        private readonly UploadsOptions _uploadsOptions;

        public LogController(IAiService aiService, AiQuota quota, IOptions<UploadsOptions> uploadsOptions)
        {
            _aiService = aiService;
            _quota = quota;
            _uploadsOptions = uploadsOptions.Value;
        }

        // POST api/log  (form-data: message=<text>, images=<file(s)>, now=2026-12-25T13:05)
        // Saves nothing: the answer is a draft for the person to check, and POST api/entry saves it.
        [HttpPost]
        public async Task<ActionResult<LogResultDto>> Log(
            [FromForm, StringLength(1000, ErrorMessage = "The text can be up to 1,000 characters.")] string? message,
            [FromForm] List<IFormFile>? images,
            [FromForm] string? now,
            CancellationToken cancellationToken)
        {
            images ??= [];

            if (string.IsNullOrWhiteSpace(message) && images.Count == 0)
                throw new BadInputException("Write something or add a photo.");

            if (images.Count > _uploadsOptions.MaxFiles || images.Any(i => i.Length > _uploadsOptions.MaxFileBytes))
                throw new BadInputException("That is too much to read at once. Try fewer photos.");

            await AiSlots.WaitAsync(cancellationToken);
            try
            {
                var localNow = ReadLocalNow(now);
                var photos = await ReadImagesAsync(images, cancellationToken);

                await _quota.UseOneAsync(User.GetUserId(), cancellationToken);
                var extracted = await _aiService.ExtractAsync(message, photos, localNow, cancellationToken);

                return new LogResultDto
                {
                    Drafts = extracted.Where(r => r.Type is not null).Select(r => AiDraftMapper.ToDraft(r, localNow)).ToList(),
                    RejectionReasons = extracted.Where(r => r.Type is null).Select(r => r.RejectionReason ?? "Nothing was recognised.").ToList()
                };
            }
            finally
            {
                AiSlots.Release();
            }
        }

        // The phone's clock, unless it is missing or wrong by more than a time zone can explain.
        private static DateTime ReadLocalNow(string? now) =>
            DateTime.TryParseExact(now, "yyyy-MM-dd'T'HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var local)
            && (local - DateTime.UtcNow).Duration() < TimeSpan.FromHours(15)
                ? local
                : DateTime.UtcNow;

        private static async Task<List<AiImage>> ReadImagesAsync(List<IFormFile> files, CancellationToken cancellationToken)
        {
            var images = new List<AiImage>(files.Count);
            foreach (var file in files)
            {
                var data = new byte[file.Length];
                await using var stream = file.OpenReadStream();
                await stream.ReadExactlyAsync(data, cancellationToken);

                images.Add(new AiImage(
                    RecognizeImage(data) ?? throw new BadInputException("One of the files is not a photo that can be read."),
                    data));
            }
            return images;
        }

        // By the first bytes, not by the name: that one can say anything.
        private static string? RecognizeImage(ReadOnlySpan<byte> data) => data switch
        {
            [0xFF, 0xD8, 0xFF, ..] => "image/jpeg",
            [0x89, (byte)'P', (byte)'N', (byte)'G', ..] => "image/png",
            [(byte)'R', (byte)'I', (byte)'F', (byte)'F', _, _, _, _, (byte)'W', (byte)'E', (byte)'B', (byte)'P', ..] => "image/webp",
            _ => null
        };
    }
}
