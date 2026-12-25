namespace EzFit.Exceptions
{
    // Thrown when the upstream AI provider call fails. The message is for the log;
    // the person gets a plain sentence from GlobalExceptionHandler.
    public class AiServiceException : Exception
    {
        public AiServiceException(string message, Exception? innerException = null) : base(message, innerException) { }
    }
}
