# EzFit

Personal fitness tracker for logging meals, workouts, and sleep. Entries come from free text or a screenshot (a nutrition label, a workout summary), and an AI service extracts structured data — calories, macros, duration, heart rate, sleep stages — instead of requiring manual form entry.

![.NET](https://img.shields.io/badge/.NET-8-512BD4)
![ASP.NET Core](https://img.shields.io/badge/ASP.NET_Core-Web_API-512BD4)
![EF Core](https://img.shields.io/badge/EF_Core-8.0.29-512BD4)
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
| `Controllers` | Thin, one per resource (`Day`, `Entry`, `Log`). Request validation and upload limits; no business logic. |
| `Services` | Day summaries, entry creation, image processing, AI extraction orchestration. |
| `Repositories` | Data access over EF Core; the service layer never touches `DbContext` directly. |
| `Data/AppDbContext.cs` | EF Core context and entity configuration against PostgreSQL. |
| `IAiService` | Extraction boundary. Implemented by `GeminiAiService`; the rest of the app has no Gemini-specific code. |

`GeminiAiService` sends free text and uploaded images to Gemini using function calling — tools named `record_meal`, `record_activity`, `record_sleep`, and `reject_entry` — and maps the structured tool-call response into entries. `reject_entry` exists so the model has an explicit way to refuse input it can't parse, instead of hallucinating values into a record.

The frontend is a Vite/React SPA: `pages/` holds the three routed views (day list, day detail, add entry), `components/` holds shared UI and shadcn-style primitives under `ui/`, and `api/` wraps the backend endpoints with Axios and TanStack Query.

## Design decisions

**1. Function calling instead of free-text parsing**
Extraction goes through Gemini's tool interface rather than asking for JSON in a prompt and parsing the reply. The tool schema is the contract, so the model returns typed arguments instead of prose that has to be regex'd or JSON-parsed with a fallback path for malformed output. The cost is coupling to a provider feature that not every model exposes the same way.

**2. `IAiService` abstraction over a direct `HttpClient` call**
Gemini is called directly over `HttpClient` with no SDK, behind an `IAiService` interface. No SDK means no dependency that lags the API and no vendor types leaking into the domain; the interface means a second provider is a new implementation, not a refactor. The cost is hand-maintaining the request/response shapes when the API changes.

**3. Header-only image checks before decoding**
`ImageService` reads image dimensions from the file header and rejects anything over `MaxPixels` / `MaxDimension` *before* the image is decoded. A small compressed file can expand to gigabytes of pixel data in memory; checking after decode is checking too late. Uploads that pass are re-encoded to WebP via SixLabors.ImageSharp.

**4. Split rate limits for the AI endpoint**
`POST /api/log` is limited to 10 requests per 60s per IP; the rest of `/api` gets 60/60s. `/api/log` costs a paid model call and image processing per request, so it needs a tighter budget than a read endpoint that hits Postgres. Both are fixed-window and partitioned by client IP.

**5. `X-Api-Key` as an acknowledged stopgap, not security**
When `Security:ApiKey` is set, `ApiKeyMiddleware` requires a matching header on every `/api` request. This raises the bar against casual scripted abuse while the app has no auth — but the key ships in the public frontend bundle, so anyone who opens devtools has it. It is not a substitute for per-user authentication, which is a planned later stage.

## API endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/day?date=YYYY-MM-DD` | Summary for a single day |
| `GET /api/day/list?count=7` | Summaries for the N most recent days (max 30) |
| `POST /api/entry?date=YYYY-MM-DD` | Create an entry manually |
| `POST /api/log?date=YYYY-MM-DD` | Form-data (`message`, `images[]`); runs AI extraction and creates the resulting entries |

Swagger UI is available at `/swagger` in development.

## Tech stack

| Component | Version |
|---|---|
| .NET / ASP.NET Core Web API | 8 |
| Entity Framework Core | 8.0.29 |
| Npgsql.EntityFrameworkCore.PostgreSQL | 8.0.11 |
| SixLabors.ImageSharp | 3.1.12 |
| Swashbuckle.AspNetCore (dev only) | 6.6.2 |
| React | 19 |
| TypeScript / Vite | Vite 8 |
| React Router | 7 |
| TanStack Query | 5 |
| Tailwind CSS | 4 |
| Radix UI (shadcn-style) | — |
| Axios, oxlint | — |

**Infrastructure:** backend as a Docker container on Render (free tier), PostgreSQL on Neon (free tier), frontend on Vercel.

## Setup

### Backend

Requires the .NET 8 SDK.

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
| `Uploads:MaxFileSizeBytes` | 10 MB | Per-file cap, enforced in `LogController` |
| `Uploads:MaxFileCount` | 5 | Max images per `/api/log` request |
| `Uploads:MaxPixels` / `MaxDimension` | — | Header-only checks in `ImageService` |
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

Set `VITE_API_URL` to match the backend profile you're running (defaults to `https://localhost:7059/api`). If the browser rejects the self-signed dev certificate, open the Swagger URL once to accept it, or point at `http://localhost:5222/api`. If the backend has `Security:ApiKey` configured, set `VITE_API_KEY` to the same value.

## Workflow

- **Git flow:** `feature/*` → `develop` → `main`, plus `hotfix/*` from `main` into both. `main` is the live app.
- **Checks:** every pull request lints and builds the frontend and builds the backend ([`check.yml`](.github/workflows/check.yml)).

## Known limitations

**No authentication.** Planned for a later stage. The API is currently gated by rate limiting, upload limits, and an optional shared `X-Api-Key` header — none of which replace per-user auth. `CurrentUser:Id` is a fixed value everywhere.

**Local dev shares the production database.** There is no separate local Postgres instance; running the backend locally reads and writes the same Neon database the deployment uses. A `docker-compose` Postgres for local development is the intended fix.

**No automated tests.** The project has no test suite yet.

**Single AI provider.** Extraction goes through Gemini only. A Claude-based fallback is planned; the `IAiService` boundary exists so it doesn't require restructuring.

**Uploaded images are not durably stored.** Render's filesystem is ephemeral — files written to `App_Data/uploads` are lost on every redeploy and cold start, so `Entry.ImagePath` values can point at files that no longer exist. External object storage is a future step.

**Free-tier cold starts.** The Render backend sleeps after 15 minutes idle; the first request after that is slow.
