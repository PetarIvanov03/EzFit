using System.ComponentModel.DataAnnotations;

namespace EzFit.DTOs.Requests
{
    // Goes both ways: what the goals screen saves is what it gets back.
    public class ProfileDto
    {
        [Required, Range(800, 10000, ErrorMessage = "The calorie goal must be between 800 and 10,000.")]
        public int? KcalTarget { get; set; }
        [Required, Range(0, 1000, ErrorMessage = "The protein goal must be between 0 and 1,000 g.")]
        public int? ProteinTarget { get; set; }
        [Required, Range(0, 1000, ErrorMessage = "The carbs goal must be between 0 and 1,000 g.")]
        public int? CarbsTarget { get; set; }
        [Required, Range(0, 1000, ErrorMessage = "The fat goal must be between 0 and 1,000 g.")]
        public int? FatsTarget { get; set; }

        [Range(14, 120, ErrorMessage = "Age must be between 14 and 120.")]
        public int? Age { get; set; }
        [Range(20, 500, ErrorMessage = "Weight must be between 20 and 500 kg.")]
        public decimal? WeightKg { get; set; }
        [Range(100, 250, ErrorMessage = "Height must be between 100 and 250 cm.")]
        public decimal? HeightCm { get; set; }
        [RegularExpression("male|female", ErrorMessage = "Choose which formula to use.")]
        public string? Gender { get; set; }
    }
}
