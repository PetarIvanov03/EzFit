using System.Net;
using System.Net.Http.Json;
using EzFit.DTOs.Responses;

namespace EzFit.Tests
{
    public class EntryTests(EzFitApp app) : IClassFixture<EzFitApp>
    {
        private Task<HttpClient> NewPersonAsync() => app.RegisterAsync($"{Guid.NewGuid():N}@example.com");

        [Fact]
        public async Task People_see_and_change_only_their_own_entries()
        {
            var (ana, boris) = (await NewPersonAsync(), await NewPersonAsync());
            var entry = (await ana.AddAsync(Entries.Meal("Ana's eggs"))).Single();
            await ana.PutAsJsonAsync("/api/profile", new { kcalTarget = 2000, proteinTarget = 100, carbsTarget = 200, fatsTarget = 70 });

            Assert.Empty(await boris.GetDaysAsync());
            Assert.Empty((await EzFitApp.ReadAsync<DayDto>(await boris.GetAsync($"/api/day?date={Entries.Today}"))).Entries);
            Assert.Equal(HttpStatusCode.NoContent, (await boris.GetAsync("/api/profile")).StatusCode);

            var change = new { date = Entries.Today, type = "meal", title = "Changed by Boris", foodKcal = 1 };
            Assert.Equal(HttpStatusCode.NotFound, (await boris.PutAsJsonAsync($"/api/entry/{entry.Id}", change)).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await boris.DeleteAsync($"/api/entry/{entry.Id}")).StatusCode);
            Assert.Equal("Ana's eggs", (await ana.GetDaysAsync()).Single().Entries.Single().Title);
        }

        [Fact]
        public async Task The_same_entry_sent_twice_is_saved_once()
        {
            var (ana, boris) = (await NewPersonAsync(), await NewPersonAsync());
            var clientId = Guid.NewGuid();

            var answers = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => ana.AddAsync(Entries.Meal(clientId: clientId))));
            Assert.Single(answers.Select(a => a.Single().Id).Distinct());
            Assert.Single((await ana.GetDaysAsync()).Single().Entries);

            // Somebody else's id gives neither the entry nor a crash.
            Assert.Equal(HttpStatusCode.BadRequest, (await boris.PostAsJsonAsync("/api/entry", new[] { Entries.Meal(clientId: clientId) })).StatusCode);
            Assert.Empty(await boris.GetDaysAsync());
        }

        [Fact]
        public async Task Entries_sent_together_are_saved_together_or_not_at_all()
        {
            var ana = await NewPersonAsync();
            var tomorrowNextYear = DateTime.UtcNow.AddYears(1).ToString("yyyy-MM-dd");

            var response = await ana.PostAsJsonAsync("/api/entry", new[] { Entries.Meal(), Entries.Meal(date: tomorrowNextYear) });
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.Empty(await ana.GetDaysAsync());
        }

        [Fact]
        public async Task New_sleep_is_added_or_takes_the_place_of_the_old_one()
        {
            var (ana, boris) = (await NewPersonAsync(), await NewPersonAsync());
            await boris.AddAsync(Entries.Sleep(300));

            async Task<int?[]> SleepOf(HttpClient person) =>
                (await person.GetDaysAsync()).Single().Entries.Where(e => e.TotalSleepMin is not null).Select(e => e.TotalSleepMin).ToArray();

            await ana.AddAsync(Entries.Meal(), Entries.Sleep(400));
            await ana.AddAsync(Entries.Sleep(20));
            Assert.Equal([400, 20], await SleepOf(ana));

            await ana.AddAsync(Entries.Sleep(450, replacesSleep: true));
            Assert.Equal([450], await SleepOf(ana));
            Assert.Equal(2, (await ana.GetDaysAsync()).Single().Entries.Count);
            Assert.Equal([300], await SleepOf(boris));
        }

        [Fact]
        public async Task Days_are_read_in_pages_from_the_newest()
        {
            var ana = await NewPersonAsync();
            await ana.AddAsync(Entries.Meal(date: "2026-01-01"), Entries.Meal(date: "2026-01-03"), Entries.Meal(date: "2026-01-02"));

            async Task<string[]> Page(string query) =>
                (await EzFitApp.ReadAsync<List<DayDto>>(await ana.GetAsync($"/api/day/list?{query}"))).Select(d => d.Date.ToString("yyyy-MM-dd")).ToArray();

            Assert.Equal(["2026-01-03", "2026-01-02"], await Page("count=2"));
            Assert.Equal(["2026-01-01"], await Page("count=2&before=2026-01-02"));
        }

        [Fact]
        public async Task The_ai_only_drafts_and_has_a_daily_limit_for_each_person()
        {
            var (ana, boris) = (await NewPersonAsync(), await NewPersonAsync());

            Task<HttpResponseMessage> Read(HttpClient person) =>
                person.PostAsync("/api/log", new MultipartFormDataContent { { new StringContent("two eggs"), "message" } });

            var result = await EzFitApp.ReadAsync<LogResultDto>(await Read(ana));
            Assert.Equal(310, result.Drafts.Single().FoodKcal);
            Assert.Empty(await ana.GetDaysAsync());

            for (var i = 1; i < EzFitApp.AiLimit; i++)
                Assert.Equal(HttpStatusCode.OK, (await Read(ana)).StatusCode);

            Assert.Equal(HttpStatusCode.TooManyRequests, (await Read(ana)).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await Read(boris)).StatusCode);
        }
    }
}
