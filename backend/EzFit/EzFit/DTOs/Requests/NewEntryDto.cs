using System.ComponentModel.DataAnnotations;
using EzFit.Entities;

namespace EzFit.DTOs.Requests
{
    public class NewEntryDto : EntryData
    {
        // Made on the phone: the same id sent again returns the entry that is already saved.
        [Required]
        public Guid? ClientId { get; set; }

        [Required]
        public DateOnly? Date { get; set; }

        // Sleep only: takes the place of the sleep already saved for that day. A watch shows the whole
        // day after a nap, so adding it to the night would count the night twice.
        public bool ReplacesSleep { get; set; }

        public override IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            foreach (var result in base.Validate(validationContext))
                yield return result;

            if (CheckDate(Date) is { } wrongDate)
                yield return wrongDate;

            if (ReplacesSleep && Type != EntryType.Sleep)
                yield return new ValidationResult("Only sleep can replace the sleep of a day.");
        }
    }
}
