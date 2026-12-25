using System.ComponentModel.DataAnnotations;
using EzFit.Accounts;

namespace EzFit.DTOs.Requests
{
    public class SignInDto
    {
        [Required(ErrorMessage = "Write your e-mail."), EmailAddress(ErrorMessage = "This is not an e-mail address."), StringLength(256)]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Write your password."), StringLength(PasswordRules.MaxLength, ErrorMessage = "The password can be up to 200 characters.")]
        public string Password { get; set; } = string.Empty;
    }

    public class RegisterDto : SignInDto
    {
        [StringLength(200)]
        public string? InviteCode { get; set; }
    }

    public class ResetPasswordDto : SignInDto
    {
        [Required(ErrorMessage = "Write the code."), StringLength(200)]
        public string Code { get; set; } = string.Empty;
    }

    public class ChangePasswordDto
    {
        [Required(ErrorMessage = "Write your current password."), StringLength(PasswordRules.MaxLength)]
        public string CurrentPassword { get; set; } = string.Empty;

        [Required(ErrorMessage = "Write the new password."), StringLength(PasswordRules.MaxLength, ErrorMessage = "The password can be up to 200 characters.")]
        public string NewPassword { get; set; } = string.Empty;
    }

    public class DeleteAccountDto
    {
        [Required(ErrorMessage = "Write your password."), StringLength(PasswordRules.MaxLength)]
        public string Password { get; set; } = string.Empty;
    }
}
