namespace EzFit.Exceptions
{
    // The person has to wait. The message says how long and is shown to them.
    public class TooManyAttemptsException : Exception
    {
        public TooManyAttemptsException(string message) : base(message) { }
    }
}
