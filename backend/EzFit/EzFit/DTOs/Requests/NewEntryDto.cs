using System.ComponentModel.DataAnnotations;

namespace EzFit.DTOs.Requests
{
    public class NewEntryDto : EntryData
    {
        // Made on the phone: the same id sent again returns the entry that is already saved.
        [Required]
        public Guid? ClientId { get; set; }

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
