<div align="center">

<img src="frontend/public/icon-192.png" width="88" alt="" />

# EzFit

**How much can I still eat today? One number answers.**<br />
Write a sentence or add a photo: a meal, a workout, a night's sleep. AI fills in the numbers, you check them and save.

[![Try the demo](https://img.shields.io/badge/▶_try_the_demo-0a6472?style=for-the-badge)](https://ezfit.ivanovp.site/demo)
&nbsp;
[![Checks](https://github.com/PetarIvanov03/ezfit/actions/workflows/check.yml/badge.svg?branch=develop)](https://github.com/PetarIvanov03/ezfit/actions/workflows/check.yml)

ASP.NET Core &nbsp;·&nbsp; PostgreSQL &nbsp;·&nbsp; React &nbsp;·&nbsp; Gemini &nbsp;·&nbsp; Render &nbsp;·&nbsp; Vercel

</div>

<br />

> [!NOTE]
> **Try the demo** (made-up data, no account): **https://ezfit.ivanovp.site/demo**. The real app on the same site needs an invite from the person who runs it.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/today-dark.png" />
    <img src="docs/screenshots/today-light.png" width="250" alt="Today: 905 kcal left, protein, carbs and fat, and one field for a sentence or a photo" />
  </picture>
  &nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/check-dark.png" />
    <img src="docs/screenshots/check-light.png" width="250" alt="Check and save: the run and the sleep that were read from one sentence" />
  </picture>
  &nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/history-dark.png" />
    <img src="docs/screenshots/history-light.png" width="250" alt="History: the last two weeks as bars and every day with its calories" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/desktop-dark.png" />
    <img src="docs/screenshots/desktop-light.png" width="780" alt="Today on a wide screen: the menu on the left, the field and the entries of the day in the middle, what is left on the right" />
  </picture>
</p>

<p align="center"><sub>Pictures from the demo: a made-up person.</sub></p>

## ✨ Highlights

**What it does**
- 🔢 **One number first:** what is left of today's calories, then protein, carbs and fat.
- ✍️ **One sentence for everything:** "Two eggs and toast. Ran 5 km in 28 min. Slept 7 h 20 min." becomes three entries.
- 📷 **Photos and screenshots:** a plate, a food label, a long screenshot from a sport or sleep app.
- 🔁 **Usual meals in one tap,** taken from what you log most.
- ✋ **By hand too,** without any AI. A comma and a dot both work.
- 📅 **History and goals:** weeks with averages, and a calculator that suggests goals.
- 🖥️ **Phone and computer:** the same functions, laid out for each. On a computer all the days are in one table with the chosen day beside it.
- 🌗 **Light and dark:** as on the device, or chosen by hand in Account.
- 🎮 **Demo** at `/demo`: the same screens on made-up data, with no account, no server and no AI.

**Built to be trusted**
- 👀 **AI only drafts.** Nothing is saved before you have seen it, and what the AI is not sure about is marked.
- 🔐 **Accounts by invite.** Everybody sees only their own entries; another person's entry answers "not found".
- 🚪 **Sign out everywhere,** and a new password signs out every other device at once.
- 📦 **Your data is yours:** download all entries as a table, delete the account with everything in it.
- 🧾 **Nothing is counted twice:** the same entry sent again after a lost answer is saved once.
- 🐢 **Works on a slow server:** the last days open at once from the phone while the free server wakes up.
- 🚦 **Limits** for sign-in attempts, requests and AI per person and day, so one person cannot use up the free quota for all.

## 🧱 How it is built

| Layer | Choice |
| :-- | :-- |
| Frontend | React 19 + Vite + TypeScript, Tailwind CSS, TanStack Query |
| Backend | ASP.NET Core Web API on .NET 10, Entity Framework Core |
| Database | PostgreSQL |
| AI | Google Gemini with function calling, behind `IAiService` |
| Accounts | Own sign-in from the platform's parts: `PasswordHasher`, random session tokens, an `AuthenticationHandler` |
| Hosting | Vercel (frontend), Render in Docker (backend), Neon (database): free plans |

```mermaid
flowchart LR
  B[Browser<br/>React] -->|session token| A[ASP.NET Core API]
  A -->|own rows only| P[(PostgreSQL)]
  A -->|text and photos| G[Gemini]
  G -.->|drafts to check| B
  D[Demo<br/>in memory] -.->|no network| B
```

Totals, averages and what is left are calculated on the phone from the entries, so they always agree with the list under them.

<details>
<summary><b>Design decisions</b></summary>
<br />

- **Function calling instead of parsing text.** The model answers through tools (`record_meal`, `record_activity`, `record_sleep`, `reject_entry`), so it returns typed values. `reject_entry` gives it a way to refuse instead of inventing numbers.
- **AI drafts, the person saves.** `POST /api/log` writes nothing. Saving goes through `POST /api/entry`, the same way as an entry typed by hand. The cost is one more tap.
- **No SDK for the AI.** Gemini is called over `HttpClient` behind `IAiService`. A second provider is a new class; the cost is keeping the request shapes by hand.
- **Photos are prepared on the phone.** The browser shrinks them and cuts long screenshots into overlapping parts. The server checks the type by the first bytes, passes the photo on and stores nothing.
- **An entry has an id made on the phone.** When an answer gets lost and the entry is sent again, the server finds the id and returns what is already saved.
- **Sessions in the database, not signed tokens.** A device holds a random token, the database only its hash. Signing out, a new password or a removed account count from the next request, and there is no signing key to keep on a server whose disk is thrown away on every start. The token goes in a header, because phones block cookies between the two domains.
- **Closed by default.** Every endpoint asks for a sign-in unless it says `[AllowAnonymous]`; a test walks through all of them.
- **No e-mails.** The app sends none, so a forgotten password goes through the owner: a one-time link, valid for a day.
- **The theme is set before the first picture** by a small file of its own, `frontend/public/theme.js`: the Content-Security-Policy allows no scripts inside the page, and later would be a flash of the wrong colours. The choice belongs to the device, so it stays after signing out.
- **The demo is another answer to the same interface.** The screens ask `Api` for everything; in the demo it lives in the memory of the page and a few rules stand in for the AI. Nothing is sent or kept, and a reload starts it over.
- **AI is counted in the database.** A restart of the free server does not give a second portion.

</details>

<details>
<summary><b>Endpoints</b></summary>
<br />

| Endpoint | Purpose |
| :-- | :-- |
| `GET /api/auth/options` | Whether new accounts are `closed`, by `invite` or `open` |
| `POST /api/auth/register`, `sign-in`, `reset` | A new session: `{ token, account }`. The only other endpoints without a sign-in |
| `GET /api/account` | Who is signed in |
| `POST /api/account/password`, `sign-out`, `sign-out-everywhere`, `delete` | Changing the password and deleting ask for the current one |
| `GET /api/people`, `POST /api/people/{id}/reset-code`, `DELETE /api/people/{id}` | Only for the owner |
| `GET /api/day?date=YYYY-MM-DD` | One day with its entries |
| `GET /api/day/list?count=30&before=YYYY-MM-DD` | The newest days that have entries (max 60); `before` reads further back |
| `POST /api/entry` | Add 1–20 entries, all or none |
| `PUT`, `DELETE /api/entry/{id}` | Change or delete an entry |
| `GET`, `PUT /api/profile` | Daily goals and the body data for the calculator |
| `POST /api/log` | Form-data (`message`, `images[]`, `now`): AI reading, returns drafts and saves nothing |

Swagger UI is at `/swagger` in development.

</details>

## 🚀 Getting started

<details>
<summary><b>1. Backend and database on this computer</b></summary>
<br />

Needs the .NET 10 SDK and Docker.

```bash
docker compose up -d                 # PostgreSQL on localhost:5432
cd backend/EzFit/EzFit
dotnet user-secrets set "Gemini:ApiKey" "<key>"           # only for reading with AI
dotnet user-secrets set "Accounts:InviteCode" "<any>"     # to make an account
dotnet run                           # http://localhost:5222, makes the tables by itself
```

```bash
cd backend/EzFit
dotnet test --solution EzFit.sln     # each group of tests makes and drops its own database
```

In development the backend refuses any database that is not on this computer.

</details>

<details>
<summary><b>2. Frontend</b></summary>
<br />

Needs Node.js 24.

```bash
cd frontend
npm ci
npm run dev      # http://localhost:5173, talks to http://localhost:5222/api
                 # http://localhost:5173/demo needs no backend
npm test         # calculations, dates, numbers, export, demo
npm run build    # type check and production build
npm run screenshots   # the pictures above, from the demo
```

</details>

<details>
<summary><b>3. Production</b></summary>
<br />

1. **Neon:** a project with PostgreSQL. Copy the connection string.
2. **Render:** a Docker web service with root `backend/EzFit/EzFit` and the settings from the table below.
3. **Vercel:** a project with root `frontend` and `VITE_API_URL=https://<backend>/api`.
4. **Register first yourself.** The first account becomes the owner of the app and takes over everything logged before there were accounts. Only then send the invite link from *Account*.

A new version applies its database changes when it starts. Before a release that has some, make a branch of the database in Neon: that is the way back.

If the owner forgets the password: set `Accounts__OwnerResetCode` in Render, open `/reset`, use the code and remove the setting.

</details>

### Settings of the backend

In Render a colon in the name becomes `__` (`Accounts__InviteCode`). Secrets never go into `appsettings.json`.

| Setting | Default | Purpose |
| :-- | :-- | :-- |
| `ConnectionStrings:DefaultConnection` | – | **Secret.** PostgreSQL |
| `Gemini:ApiKey` | – | **Secret.** Without it only reading with AI does not work |
| `Accounts:InviteCode` | empty | **Secret.** Whoever has it can make an account. Empty: nobody can |
| `Accounts:OpenRegistration` | `false` | `true`: anybody can make an account without a code |
| `Accounts:OwnerResetCode` | – | **Secret.** Only for the moment when the owner has forgotten the password |
| `AiLimits:PerPersonPerDay` / `TotalPerDay` | 40 / 400 | Readings with AI |
| `RateLimiting:SignIn` / `Log` / `Api` | 60 in 5 min / 10 / 120 a minute | Per address for signing in (and 10 tries in 15 min for one e-mail), per person for the rest |
| `Uploads:MaxFiles` / `MaxFileBytes` / `MaxTotalBytes` | 20 / 3 MB / 14 MB | One request with photos |
| `Cors:Origins` | the live site and localhost | Which sites may call the backend |
| `Gemini:Model` | see `appsettings.json` | The model that reads |

## 🔁 Workflow

- **Git flow:** `feature/*` → `develop` → `main`, plus `hotfix/*` from `main` into both. `main` is the live app.
- **Checks:** every pull request lints, tests and builds the frontend, and builds the backend and tests it against a real PostgreSQL ([`check.yml`](.github/workflows/check.yml)).
- **Versions:** each merge into `main` gets a number by itself, `2026.12.1`, with a page under [Releases](https://github.com/PetarIvanov03/ezfit/releases).
- **Migrations:** changes of the database are files in `backend/EzFit/EzFit/Migrations/`. They only add in one release and remove in the next, so the version that is still running keeps working.

## 📚 Documentation

| File | For | What is in it |
| :-- | :-- | :-- |
| [README.md](README.md) | everyone | This page |
| [CLAUDE.md](CLAUDE.md) | AI-assisted development | Rules, conventions and checks |
| [SECURITY.md](SECURITY.md) | everyone | How to report a weakness |

## 📁 Project structure

```
backend/EzFit/
  EzFit/               the API
    Accounts/          sign-in, sessions, passwords, invites, people
    Controllers/       one for each resource, no logic
    Services/          entries, reading with AI, daily limit
    Repositories/      database access for days, entries and goals
    Entities/, Data/   tables and their configuration
    Migrations/        the changes of the database
  EzFit.Tests/         the whole API against a real PostgreSQL
frontend/src/
  api/                 everything from outside, behind one interface (`Api`)
  pages/, components/  the screens and what they are made of
  lib/                 calculations, with their tests
  demo/                the made-up person and the rules that stand in for the AI
docs/screenshots/      pictures of the demo
docker-compose.yml     PostgreSQL for working on this computer
.github/               checks and template for pull requests
```

## ⚠️ Known limits

1. The free server sleeps after 15 minutes without visitors; the first request after that takes up to a minute.
2. One AI provider. When its free quota is used up, adding by hand still works.
3. No offline saving: without internet the app shows the last days and says why it cannot save.

The font is [Manrope](https://github.com/googlefonts/manrope), under the [Open Font License](frontend/public/licenses/manrope.txt).

<br />

<p align="center"><sub>Built with AI assistance (Claude Code). <a href="CLAUDE.md">CLAUDE.md</a> documents the conventions it follows.</sub></p>
