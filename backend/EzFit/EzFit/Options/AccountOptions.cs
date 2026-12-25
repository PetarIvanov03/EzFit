namespace EzFit.Options
{
    public class AccountOptions
    {
        public const string SectionName = "Accounts";

        // Whoever knows it can make an account. Empty: nobody can.
        public string? InviteCode { get; set; }

        // True: everybody can make an account, without a code.
        public bool OpenRegistration { get; set; }

        // For the owner's own forgotten password: set it on the server, use it once, remove it.
        public string? OwnerResetCode { get; set; }
    }
}
