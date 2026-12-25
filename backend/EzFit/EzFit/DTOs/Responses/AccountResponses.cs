namespace EzFit.DTOs.Responses
{
    // Who can make an account right now: "closed", "invite" or "open".
    public record SignUpOptionsDto(string Registration);

    public record SignedInDto(string Token, AccountDto Account);

    public record AccountDto(string Email, bool IsOwner);

    public record PeopleDto(string? InviteCode, List<PersonDto> People);

    // The owner sees who has an account and whether it is in use, never what is logged in it.
    public record PersonDto(int Id, string Email, bool IsOwner, DateTime RegisteredAt, DateTime? LastUsedAt);

    public record ResetCodeDto(string Code, DateTime ExpiresAt);
}
