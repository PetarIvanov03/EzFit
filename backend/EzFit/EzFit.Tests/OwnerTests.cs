using System.Net;
using System.Net.Http.Json;
using EzFit.DTOs.Responses;

namespace EzFit.Tests
{
    // Each test starts with an empty app, because the first person to register is special.
    public class OwnerTests : IAsyncLifetime
    {
        private readonly EzFitApp _app = new();

        public ValueTask InitializeAsync() => _app.InitializeAsync();

        public async ValueTask DisposeAsync()
        {
            await _app.DisposeAsync();
            GC.SuppressFinalize(this);
        }

        [Fact]
        public async Task The_first_person_takes_over_what_was_logged_before_accounts()
        {
            _app.CreateClient(); // starts the app, which makes the tables
            await _app.RunAsync("""
                INSERT INTO "Users" ("Id", "Email", "PasswordHash", "CreatedAt", "IsOwner") VALUES (1, 'Me@Example.com', '', now(), false);
                INSERT INTO "Days" ("UserId", "Date") VALUES (1, '2026-08-18');
                INSERT INTO "Entries" ("DayId", "Type", "Title", "CreatedAt") SELECT "Id", 'Note', 'From before', now() FROM "Days";
                SELECT setval(pg_get_serial_sequence('"Users"', 'Id'), 1);
                """);

            var owner = await _app.RegisterAsync("me@example.com");
            var second = await _app.RegisterAsync("second@example.com");

            Assert.Equal("From before", (await owner.GetDaysAsync()).Single().Entries.Single().Title);
            Assert.Empty(await second.GetDaysAsync());
            Assert.True((await EzFitApp.ReadAsync<AccountDto>(await owner.GetAsync("/api/account"))).IsOwner);
            Assert.False((await EzFitApp.ReadAsync<AccountDto>(await second.GetAsync("/api/account"))).IsOwner);
        }

        [Fact]
        public async Task Of_many_people_registering_at_once_one_is_the_owner()
        {
            _app.CreateClient();
            var people = await Task.WhenAll(Enumerable.Range(0, 6).Select(i => _app.RegisterAsync($"person{i}@example.com")));
            var accounts = await Task.WhenAll(people.Select(async p => await EzFitApp.ReadAsync<AccountDto>(await p.GetAsync("/api/account"))));
            Assert.Single(accounts, a => a.IsOwner);
        }

        [Fact]
        public async Task Only_the_owner_manages_people()
        {
            var owner = await _app.RegisterAsync("owner@example.com");
            var member = await _app.RegisterAsync("member@example.com");
            await member.AddAsync(Entries.Meal());

            var people = await EzFitApp.ReadAsync<PeopleDto>(await owner.GetAsync("/api/people"));
            Assert.Equal(["owner@example.com", "member@example.com"], people.People.Select(p => p.Email));
            var (ownerId, memberId) = (people.People[0].Id, people.People[1].Id);

            Assert.Equal(HttpStatusCode.Forbidden, (await member.GetAsync("/api/people")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await member.DeleteAsync($"/api/people/{ownerId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await member.PostAsync($"/api/people/{ownerId}/reset-code", null)).StatusCode);

            // Nobody can remove the only owner, not even by deleting the own account.
            Assert.Equal(HttpStatusCode.NotFound, (await owner.DeleteAsync($"/api/people/{ownerId}")).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await owner.PostAsJsonAsync("/api/account/delete", new { password = EzFitApp.Password })).StatusCode);

            // A removed person is out at once.
            Assert.Equal(HttpStatusCode.NoContent, (await owner.DeleteAsync($"/api/people/{memberId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await member.GetAsync("/api/day/list")).StatusCode);
        }

        [Fact]
        public async Task A_reset_code_works_once_and_only_for_its_person()
        {
            var owner = await _app.RegisterAsync("owner@example.com");
            var member = await _app.RegisterAsync("member@example.com");
            var memberId = (await EzFitApp.ReadAsync<PeopleDto>(await owner.GetAsync("/api/people"))).People[1].Id;
            var code = (await EzFitApp.ReadAsync<ResetCodeDto>(await owner.PostAsync($"/api/people/{memberId}/reset-code", null))).Code;

            Task<HttpResponseMessage> Reset(string email) =>
                _app.CreateClient().PostAsJsonAsync("/api/auth/reset", new { email, code, password = "yellow window seven" });

            Assert.Equal(HttpStatusCode.BadRequest, (await Reset("owner@example.com")).StatusCode);

            var signedIn = _app.SignedIn(await EzFitApp.ReadAsync<SignedInDto>(await Reset("member@example.com")));
            Assert.Equal(HttpStatusCode.OK, (await signedIn.GetAsync("/api/account")).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await member.GetAsync("/api/account")).StatusCode);

            Assert.Equal(HttpStatusCode.BadRequest, (await Reset("member@example.com")).StatusCode);
        }
    }
}
