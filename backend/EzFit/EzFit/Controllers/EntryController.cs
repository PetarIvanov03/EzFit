using System.ComponentModel.DataAnnotations;
using EzFit.Accounts;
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

        public EntryController(IEntryService entryService)
        {
            _entryService = entryService;
        }

        // POST api/entry
        [HttpPost]
        public async Task<ActionResult<List<EntryDto>>> Add([FromBody, MinLength(1), MaxLength(20)] List<NewEntryDto> entries, CancellationToken cancellationToken) =>
            await _entryService.AddAsync(User.GetUserId(), entries, cancellationToken);

        // PUT api/entry/5
        [HttpPut("{id:int}")]
        public async Task<ActionResult<EntryDto>> Update(int id, [FromBody] UpdateEntryDto entry, CancellationToken cancellationToken) =>
            await _entryService.UpdateAsync(User.GetUserId(), id, entry, cancellationToken) is { } updated ? updated : NotFound();

        // DELETE api/entry/5
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken) =>
            await _entryService.DeleteAsync(User.GetUserId(), id, cancellationToken) ? NoContent() : NotFound();
    }
}
