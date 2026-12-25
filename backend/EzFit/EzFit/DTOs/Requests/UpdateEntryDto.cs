using System.ComponentModel.DataAnnotations;

namespace EzFit.DTOs.Requests
{
    public class UpdateEntryDto : EntryData
    {
        [Required]
        public DateOnly? Date { get; set; }

        public override IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            foreach (var result in base.Validate(validationContext))
                yield return result;

            if (CheckDate(Date) is { } wrongDate)
                yield return wrongDate;
        }
    }
}
