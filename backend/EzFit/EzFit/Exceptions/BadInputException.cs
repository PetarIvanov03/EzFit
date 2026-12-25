namespace EzFit.Exceptions
{
    // The request cannot be done as it was sent. The message is shown to the person.
    public class BadInputException : Exception
    {
        public BadInputException(string message) : base(message) { }
    }
}
