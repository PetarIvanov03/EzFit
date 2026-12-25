using System.Net;
using System.Net.Http.Json;
using EzFit.DTOs.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace EzFit.Tests
{
    public class AccountTests(EzFitApp app) : IClassFixture<EzFitApp>
    {
        private static string NewEmail() => $"{Guid.NewGuid():N}@example.com";

        [Fact]
        public async Task Strangers_get_nothing_from_any_endpoint()
        {
            var stranger = app.CreateClient();
            var endpoints = app.Services.GetServices<EndpointDataSource>().SelectMany(s => s.Endpoints).OfType<RouteEndpoint>().ToList();
            Assert.True(endpoints.Count > 15);

            foreach (var endpoint in endpoints)
            {
                var path = "/" + endpoint.RoutePattern.RawText!.Replace("{id:int}", "1");
                var method = endpoint.Metadata.GetMetadata<HttpMethodMetadata>()!.HttpMethods.Single();
                var isOpen = endpoint.Metadata.GetMetadata<IAllowAnonymous>() is not null;
                Assert.Equal(path.StartsWith("/api/Auth/"), isOpen);

                if (!isOpen)
                {
                    var response = await stranger.SendAsync(new HttpRequestMessage(new HttpMethod(method), path));
                    Assert.True(response.StatusCode == HttpStatusCode.Unauthorized, $"{method} {path} answered {response.StatusCode}");
                }
            }
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("come-out")]
        public async Task Registration_needs_the_invite_code(string? code) =>
            Assert.Equal(HttpStatusCode.BadRequest, (await app.TryRegisterAsync(NewEmail(), code)).StatusCode);

        [Theory]
        [InlineData("too short")]
        [InlineData("passwordpassword")]
        [InlineData("123456789012345")]
        [InlineData("aaaaaaaaaaaaaaaaaaaa")]
        public async Task Weak_passwords_are_refused(string password) =>
            Assert.Equal(HttpStatusCode.BadRequest, (await app.TryRegisterAsync(NewEmail(), password: password)).StatusCode);

        [Fact]
        public async Task One_e_mail_has_one_account_whatever_the_capitals()
        {
            var email = NewEmail();
            await app.RegisterAsync(email);
            Assert.Equal(HttpStatusCode.BadRequest, (await app.TryRegisterAsync($" {email.ToUpperInvariant()} ")).StatusCode);
            await app.SignInAsync(email.ToUpperInvariant());
        }

        [Fact]
        public async Task A_wrong_name_and_a_wrong_password_get_the_same_answer()
        {
            var email = NewEmail();
            await app.RegisterAsync(email);

            async Task<string?> Answer(string who) =>
                (await (await app.CreateClient().PostAsJsonAsync("/api/auth/sign-in", new { email = who, password = "something else entirely" }))
                    .Content.ReadFromJsonAsync<Problem>())!.Detail;

            var wrongPassword = await Answer(email);
            Assert.NotNull(wrongPassword);
            Assert.Equal(wrongPassword, await Answer(NewEmail()));
        }

        [Fact]
        public async Task Guessing_a_password_is_stopped()
        {
            var email = NewEmail();
            await app.RegisterAsync(email);

            var answers = new List<HttpStatusCode>();
            for (var i = 0; i < 12; i++)
                answers.Add((await app.CreateClient().PostAsJsonAsync("/api/auth/sign-in", new { email, password = $"wrong guess number {i}" })).StatusCode);

            Assert.Equal(HttpStatusCode.TooManyRequests, answers[^1]);
        }

        [Fact]
        public async Task Signing_out_ends_the_session_on_the_server()
        {
            var email = NewEmail();
            var phone = await app.RegisterAsync(email);
            var laptop = await app.SignInAsync(email);

            await phone.PostAsync("/api/account/sign-out", null);
            Assert.Equal(HttpStatusCode.Unauthorized, (await phone.GetAsync("/api/account")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await laptop.GetAsync("/api/account")).StatusCode);

            await laptop.PostAsync("/api/account/sign-out-everywhere", null);
            Assert.Equal(HttpStatusCode.Unauthorized, (await laptop.GetAsync("/api/account")).StatusCode);
        }

        [Fact]
        public async Task A_new_password_signs_out_the_other_devices()
        {
            var email = NewEmail();
            var phone = await app.RegisterAsync(email);
            var lost = await app.SignInAsync(email);

            var wrong = await phone.PostAsJsonAsync("/api/account/password", new { currentPassword = "not this one at all", newPassword = "yellow window seven" });
            Assert.Equal(HttpStatusCode.BadRequest, wrong.StatusCode);

            var changed = await phone.PostAsJsonAsync("/api/account/password", new { currentPassword = EzFitApp.Password, newPassword = "yellow window seven" });
            Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await phone.GetAsync("/api/account")).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await lost.GetAsync("/api/account")).StatusCode);
            await app.SignInAsync(email, "yellow window seven");
        }

        [Fact]
        public async Task An_expired_session_is_refused()
        {
            var email = NewEmail();
            var phone = await app.RegisterAsync(email);
            await app.RunAsync($"""UPDATE "Sessions" SET "ExpiresAt" = now() - interval '1 minute' WHERE "UserId" = (SELECT "Id" FROM "Users" WHERE "Email" = '{email}')""");
            Assert.Equal(HttpStatusCode.Unauthorized, (await phone.GetAsync("/api/account")).StatusCode);
        }

        [Fact]
        public async Task A_session_in_use_is_extended()
        {
            var email = NewEmail();
            var phone = await app.RegisterAsync(email);
            var ofPerson = $"""WHERE "UserId" = (SELECT "Id" FROM "Users" WHERE "Email" = '{email}')""";
            await app.RunAsync($"""UPDATE "Sessions" SET "LastUsedAt" = now() - interval '80 days', "ExpiresAt" = now() + interval '10 days' {ofPerson}""");
            await phone.GetAsync("/api/account");

            // Would be over by now without the visit above.
            await app.RunAsync($"""UPDATE "Sessions" SET "ExpiresAt" = "ExpiresAt" - interval '11 days' {ofPerson}""");
            Assert.Equal(HttpStatusCode.OK, (await phone.GetAsync("/api/account")).StatusCode);
        }

        [Fact]
        public async Task Deleting_an_account_asks_for_the_password_and_takes_everything_with_it()
        {
            var email = NewEmail();
            await app.RegisterAsync(NewEmail()); // so that this one is not the owner, whatever runs first
            var phone = await app.RegisterAsync(email);
            await phone.AddAsync(Entries.Meal());

            Assert.Equal(HttpStatusCode.BadRequest, (await phone.PostAsJsonAsync("/api/account/delete", new { password = "not this one at all" })).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await phone.PostAsJsonAsync("/api/account/delete", new { password = EzFitApp.Password })).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await phone.GetAsync("/api/account")).StatusCode);

            // The same e-mail starts from nothing.
            Assert.Empty(await (await app.RegisterAsync(email)).GetDaysAsync());
        }

        private record Problem(string? Detail);
    }
}
