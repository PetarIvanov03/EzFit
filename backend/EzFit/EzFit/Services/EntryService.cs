using EzFit.DTOs.Requests;
using EzFit.DTOs.Responses;
using EzFit.Entities;
using EzFit.Exceptions;
using EzFit.Repositories.Interfaces;
using EzFit.Services.Interfaces;
using EzFit.Services.Mappers;

namespace EzFit.Services
{
    public class EntryService : IEntryService
    {
        private readonly IEntryRepository _entryRepository;
        private readonly IDayRepository _dayRepository;

        public EntryService(IEntryRepository entryRepository, IDayRepository dayRepository)
        {
            _entryRepository = entryRepository;
            _dayRepository = dayRepository;
        }

        // Entries checked together are saved together: one bad entry saves none of them.
        // A phone that got no answer sends the same client ids again and gets back what is already saved.
        public async Task<List<EntryDto>> AddAsync(int userId, IReadOnlyList<NewEntryDto> entries, CancellationToken cancellationToken = default)
        {
            var clientIds = entries.Select(e => e.ClientId!.Value).ToList();
            if (clientIds.Distinct().Count() != clientIds.Count)
                throw new BadInputException("The same entry was sent twice.");

            var saved = await _entryRepository.GetByClientIdsAsync(userId, clientIds, cancellationToken);
            var missing = entries.Where(e => !saved.ContainsKey(e.ClientId!.Value)).ToList();

            if (missing.Count > 0)
            {
                var added = await AddMissingAsync(userId, missing, cancellationToken);
                saved = await _entryRepository.GetByClientIdsAsync(userId, clientIds, cancellationToken);

                // Not added and still not there: the id belongs to somebody else's entry.
                if (!added && saved.Count < clientIds.Count)
                    throw new BadInputException("The entries could not be saved. Please try again.");
            }

            return clientIds.Select(id => saved[id]).ToList();
        }

        public async Task<EntryDto?> UpdateAsync(int userId, int id, UpdateEntryDto dto, CancellationToken cancellationToken = default)
        {
            var entry = await _entryRepository.FindAsync(userId, id, cancellationToken);
            if (entry is null)
                return null;

            if (entry.Type != dto.Type)
                throw new BadInputException("The kind of an entry cannot be changed. Delete it and add a new one.");

            EntryMapper.Apply(dto, entry);
            entry.DayId = await _dayRepository.GetOrCreateIdAsync(userId, dto.Date!.Value, cancellationToken);
            await _entryRepository.SaveAsync(cancellationToken);

            return await _entryRepository.GetAsync(userId, id, cancellationToken);
        }

        public Task<bool> DeleteAsync(int userId, int id, CancellationToken cancellationToken = default) =>
            _entryRepository.DeleteAsync(userId, id, cancellationToken);

        private async Task<bool> AddMissingAsync(int userId, List<NewEntryDto> entries, CancellationToken cancellationToken)
        {
            var dayIds = new Dictionary<DateOnly, int>();
            foreach (var date in entries.Select(e => e.Date!.Value).Distinct())
                dayIds[date] = await _dayRepository.GetOrCreateIdAsync(userId, date, cancellationToken);

            var created = entries.Select(dto =>
            {
                var entry = new Entry
                {
                    ClientId = dto.ClientId,
                    DayId = dayIds[dto.Date!.Value],
                    CreatedAt = DateTime.UtcNow
                };
                EntryMapper.Apply(dto, entry);
                return entry;
            }).ToList();

            var clearSleepOfDays = entries.Where(e => e.ReplacesSleep).Select(e => dayIds[e.Date!.Value]).Distinct().ToList();
            return await _entryRepository.TryAddAsync(created, clearSleepOfDays, cancellationToken);
        }
    }
}
