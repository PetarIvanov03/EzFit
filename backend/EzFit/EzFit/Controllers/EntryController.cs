using System.ComponentModel.DataAnnotations;
using EzFit.DTOs.Requests;
using EzFit.DTOs.Responses;
using EzFit.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EzFit.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [EnableRateLimiting("api")]
    public class EntryController : ControllerBase
    {
        private readonly IEntryService _entryService;
        private readonly ICurrentUserProvider _currentUser;

        public EntryController(IEntryService entryService, ICurrentUserProvider currentUser)
        {
            _entryService = entryService;
            _currentUser = currentUser;
        }

        // POST api/entry
        [HttpPost]
        public async Task<ActionResult<List<EntryDto>>> Add([FromBody, MinLength(1), MaxLength(20)] List<NewEntryDto> entries, CancellationToken cancellationToken) =>
            await _entryService.AddAsync(_currentUser.UserId, entries, cancellationToken);

        // PUT api/entry/5
        [HttpPut("{id:int}")]
        public async Task<ActionResult<EntryDto>> Update(int id, [FromBody] UpdateEntryDto entry, CancellationToken cancellationToken) =>
            await _entryService.UpdateAsync(_currentUser.UserId, id, entry, cancellationToken) is { } updated ? updated : NotFound();

        // DELETE api/entry/5
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken) =>
            await _entryService.DeleteAsync(_currentUser.UserId, id, cancellationToken) ? NoContent() : NotFound();
    }
}
