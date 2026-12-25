# EzFit

How much can I still eat today? EzFit answers with one number. Write or photograph a meal, a workout or a night's sleep: AI turns it into calories, macros, minutes and heart rate, you check the numbers and save.

![.NET](https://img.shields.io/badge/.NET-10-512BD4)
![ASP.NET Core](https://img.shields.io/badge/ASP.NET_Core-Web_API-512BD4)
![EF Core](https://img.shields.io/badge/EF_Core-10-512BD4)
![PostgreSQL](https://img.shields.io/badge/DB-PostgreSQL-336791)
![React](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-Vite_8-3178C6)
![Docker](https://img.shields.io/badge/Deploy-Docker_on_Render-2496ED)

**Live:** https://ez-fit.vercel.app

## Architecture

```
Controllers → Services → Repositories → AppDbContext → PostgreSQL
                  ↓
              IAiService → Gemini
```

| Layer | Responsibility |
|---|---|
| `Controllers` | Thin, one per resource (`Day`, `Entry`, `Log`, `Profile`). Request validation and upload limits; no business logic. |
| `Services` | Entries, AI extraction and the mapping of its answer into drafts. |
| `Repositories` | Data access over EF Core; the service layer never touches `DbContext` directly. |
| `Data/AppDbContext.cs` | EF Core context and entity configuration against PostgreSQL. |
| `IAiService` | Extraction boundary. Implemented by `GeminiAiService`; the rest of the app has no Gemini-specific code. |

`GeminiAiService` sends free text and uploaded images to Gemini using function calling — tools named `record_meal`, `record_activity`, `record_sleep`, and `reject_entry` — and maps the structured tool-call response into drafts, which the person checks before anything is saved. `reject_entry` exists so the model has an explicit way to refuse input it can't parse, instead of hallucinating values into a record.

The frontend is a Vite/React SPA. `pages/` holds the screens (a day, history, goals), `components/` what they are made of, `lib/` the calculations and their tests, and `api/` one interface, `Api`, with everything the screens need from outside. Totals, averages and what is left are calculated on the phone from the entries, so they always agree with the list under them.

## Design decisions

**1. Function calling instead of free-text parsing**
Extraction goes through Gemini's tool interface rather than asking for JSON in a prompt and parsing the reply. The tool schema is the contract, so the model returns typed arguments instead of prose that has to be regex'd or JSON-parsed with a fallback path for malformed output. The cost is coupling to a provider feature that not every model exposes the same way.

**2. `IAiService` abstraction over a direct `HttpClient` call**
Gemini is called directly over `HttpClient` with no SDK, behind an `IAiService` interface. No SDK means no dependency that lags the API and no vendor types leaking into the domain; the interface means a second provider is a new implementation, not a refactor. The cost is hand-maintaining the request/response shapes when the API changes.

**3. AI drafts, the person saves**
`POST /api/log` returns drafts and writes nothing. Saving goes through `POST /api/entry`, the same way as an entry typed by hand. A guess of the model never lands in the history unseen, and drafts it is unsure about are marked. The cost is one more tap.

**4. Photos are prepared on the phone**
The browser shrinks photos to WebP and cuts long screenshots into overlapping parts before sending. Uploads are small, and the server never decodes a file from a stranger: it checks the type by the first bytes, passes the photo on and stores nothing.

**5. An entry has an id made on the phone**
When an answer gets lost and the same entry is sent again, the server finds the id and returns what is already saved, so nothing is counted twice.

**6. Split rate limits for the AI endpoint**
`POST /api/log` is limited to 10 requests per 60s per IP; the rest of `/api` gets 60/60s. `/api/log` costs a model call per request, so it needs a tighter budget than a read endpoint that hits Postgres. Both are fixed-window and partitioned by client IP.

**7. `X-Api-Key` as an acknowledged stopgap, not security**
When `Security:ApiKey` is set, `ApiKeyMiddleware` requires a matching header on every `/api` request. This raises the bar against casual scripted abuse while the app has no auth — but the key ships in the public frontend bundle, so anyone who opens devtools has it. It is not a substitute for per-user authentication, which is a planned later stage.

## API endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/day?date=YYYY-MM-DD` | One day with its entries |
| `GET /api/day/list?count=30&before=YYYY-MM-DD` | The newest days that have entries (max 60); `before` reads further back |
| `POST /api/entry` | Add 1–20 entries, all or none |
| `PUT /api/entry/{id}`, `DELETE /api/entry/{id}` | Change or delete an entry |
| `GET /api/profile`, `PUT /api/profile` | Daily goals and the body data for the calculator |
| `POST /api/log` | Form-data (`message`, `images[]`, `now`); AI extraction, returns drafts and saves nothing |

Swagger UI is available at `/swagger` in development.

## Tech stack

| Component | Version |
|---|---|
| .NET / ASP.NET Core Web API | 10 |
| Entity Framework Core | 10 |
| Npgsql.EntityFrameworkCore.PostgreSQL | 10 |
| Swashbuckle.AspNetCore (dev only) | 10 |
| React | 19 |
| TypeScript / Vite | Vite 8 |
| React Router | 7 |
| TanStack Query | 5 |
| Tailwind CSS | 4 |
| Vitest, oxlint | — |

**Infrastructure:** backend as a Docker container on Render (free tier), PostgreSQL on Neon (free tier), frontend on Vercel.

## Setup

### Backend

Requires the .NET 10 SDK.

**1. Configure secrets**

```sh
cd backend/EzFit/EzFit
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<postgres connection string>"
dotnet user-secrets set "Gemini:ApiKey" "<gemini api key>"
dotnet user-secrets set "Security:ApiKey" "<shared api key>"
```

Never put these in `appsettings.json` or `appsettings.Development.json`.

| Setting | Notes |
|---|---|
| `ConnectionStrings:DefaultConnection` | PostgreSQL connection string. See *Known limitations* — local dev currently points at the production database. |
| `Gemini:ApiKey` | Required for `/api/log`. `/api/entry` and `/api/day` work without it. |
| `Gemini:Model` | Optional, defaults to `gemini-3.5-flash`. |
| `Security:ApiKey` | Optional. Unset locally, the check no-ops and logs a startup warning. |

**2. Run**

```sh
dotnet run --launch-profile https
```

Serves on `https://localhost:7059` and `http://localhost:5222`.

**3. Non-secret configuration** (`appsettings.json`, overridable via env vars)

| Key | Default | Purpose |
|---|---|---|
| `Uploads:MaxFiles` / `MaxFileBytes` / `MaxTotalBytes` | 20 / 3 MB / 14 MB | What one `/api/log` request may carry |
| `RateLimiting:Log:PermitLimit` / `WindowSeconds` | 10 / 60s | `POST /api/log` |
| `RateLimiting:Api:PermitLimit` / `WindowSeconds` | 60 / 60s | Rest of `/api` |
| `CurrentUser:Id` | 1 | Fixed user id read by `ICurrentUserProvider` until auth lands |

### Frontend

Requires Node.js.

```sh
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Set `VITE_API_URL` to match the backend you're running (defaults to `http://localhost:5222/api`). If the backend has `Security:ApiKey` configured, set `VITE_API_KEY` to the same value.

## Workflow

- **Git flow:** `feature/*` → `develop` → `main`, plus `hotfix/*` from `main` into both. `main` is the live app.
- **Checks:** every pull request lints, tests and builds the frontend and builds the backend ([`check.yml`](.github/workflows/check.yml)).

## Known limitations

**No authentication.** Planned for a later stage. The API is currently gated by rate limiting, upload limits, and an optional shared `X-Api-Key` header — none of which replace per-user auth. `CurrentUser:Id` is a fixed value everywhere.

**Local dev shares the production database.** There is no separate local Postgres instance; running the backend locally reads and writes the same Neon database the deployment uses. A `docker-compose` Postgres for local development is the intended fix.

**No backend tests.** The calculations in the frontend are tested with Vitest; the backend has no test suite yet.

**Single AI provider.** Extraction goes through Gemini only. A Claude-based fallback is planned; the `IAiService` boundary exists so it doesn't require restructuring.

**Free-tier cold starts.** The Render backend sleeps after 15 minutes idle; the first request after that takes up to a minute. The app shows the last known days in the meantime.
