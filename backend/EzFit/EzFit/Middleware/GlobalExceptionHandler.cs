using EzFit.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace EzFit.Middleware
{
    // Every error leaves as ProblemDetails with a "detail" that can be shown to the person,
    // or without one when there is nothing useful to say. Never exception text of our own bugs.
    public class GlobalExceptionHandler : IExceptionHandler
    {
        private readonly IProblemDetailsService _problemDetailsService;
        private readonly IHostEnvironment _environment;
        private readonly ILogger<GlobalExceptionHandler> _logger;

        public GlobalExceptionHandler(
            IProblemDetailsService problemDetailsService,
            IHostEnvironment environment,
            ILogger<GlobalExceptionHandler> logger)
        {
            _problemDetailsService = problemDetailsService;
            _environment = environment;
            _logger = logger;
        }

        public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
        {
            // The person left; there is nobody to answer.
            if (exception is OperationCanceledException && httpContext.RequestAborted.IsCancellationRequested)
                return true;

            var (statusCode, detail) = exception switch
            {
                BadInputException => (StatusCodes.Status400BadRequest, exception.Message),
                TooManyAttemptsException => (StatusCodes.Status429TooManyRequests, exception.Message),
                GeminiRateLimitException => (StatusCodes.Status429TooManyRequests, exception.Message),
                AiServiceException => (StatusCodes.Status502BadGateway, "The AI did not answer. Try again in a minute, or add the entry by hand."),
                BadHttpRequestException tooBig when tooBig.StatusCode == StatusCodes.Status413PayloadTooLarge
                    => (StatusCodes.Status413PayloadTooLarge, "That is too much to send at once. Try fewer photos."),
                BadHttpRequestException bad => (bad.StatusCode, null),
                _ => (StatusCodes.Status500InternalServerError, _environment.IsDevelopment() ? exception.ToString() : null)
            };

            if (statusCode >= 500)
                _logger.LogError(exception, "Unhandled exception processing {Method} {Path}", httpContext.Request.Method, httpContext.Request.Path);

            httpContext.Response.StatusCode = statusCode;

            return await _problemDetailsService.TryWriteAsync(new ProblemDetailsContext
            {
                HttpContext = httpContext,
                Exception = exception,
                ProblemDetails = new ProblemDetails { Status = statusCode, Detail = detail }
            });
        }
    }
}
