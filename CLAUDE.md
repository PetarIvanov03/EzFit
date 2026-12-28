# EzFit

Fitness tracker for a few invited people: meals, workouts and sleep from free text or a photo.
`README.md` has the architecture, the design decisions, the settings and the known limitations. Read it first.

Planning documents are kept outside this repo. If they are available in the session, follow them; never copy personal data here.

## Rules that are easy to break

- **Whose row is it?** Every query for days, entries and goals has the person's id in it (`User.GetUserId()`). Somebody
  else's row answers 404, exactly like one that does not exist. A new endpoint gets a test with two people.
- **Closed by default.** An endpoint without a sign-in needs `[AllowAnonymous]` and a very good reason.
- **AI never saves.** It returns drafts; its answer is checked like any other input.
- **Never the live database.** Only the one from `docker-compose.yml`. No connection string of the live one on this
  computer, and no `dotnet ef database update` against it: a release applies its migrations by itself.
- **Migrations add first.** The old version runs until the new one is up, so a column is removed a release later.
- **`Api` in `frontend/src/api/types.ts`** is everything the screens need from outside. Screens never call `fetch`.
  A new method there is written twice: in `server.ts` and in `demo/api.ts`.
- **The demo sends and keeps nothing:** no request, no `localStorage`.
- **Nothing of one person stays for the next** on the same phone: what is kept in `localStorage` is cleared with the
  sign-in (`App.tsx`). Only the light or dark choice stays: it belongs to the device.
- **Colours are names from `index.css`,** never written in a component. The dark ones are there twice, and the colour of the
  browser bar is also in `public/theme.js` and `lib/theme.ts`: change them together.

## Branches

| Branch | From | Merges into | Purpose |
| :-- | :-- | :-- | :-- |
| `main` | — | — | Production: Vercel serves the frontend, Render the backend. Only release and hotfix merges. |
| `develop` | `main` | — | Integration; the base for PRs. |
| `feature/<name>` | `develop` | `develop` | One feature, fix or docs change per branch. |
| `hotfix/<name>` | `main` | `main` and `develop` | Urgent fix to production. |
| `experiment/<name>` | `develop` | never | Trying uncertain ideas; no PR. |

- Never commit directly to `main` or `develop`.
- `main` is the user's only: never push to it, open a PR into it or merge into it.
- Open PRs only into `develop`, and only after the user has said yes. The user reviews and merges.
- Merges into `main` use merge commits (no squash), so `main` and `develop` stay comparable.
- Never force-push and never use `--no-verify` (deny rules in `.claude/settings.json`).
- `.claude/hooks/guard.mjs` asks or refuses before a risky git command;
  it is a shared copy, not changed here.
- The number of a version (`2026.12.1`) is given by `.github/version.mjs` after a merge into `main`, with a tag and a release.
  Nobody types it, and that file is a copy, the same in all the apps: it is not changed here.

## Ask first (always)

1. **What goes into `develop`.** On your own `feature/*` branch commit and push without asking, once the checks pass
   (subject ≤ 60 chars, imperative, body = what & why). Before opening the PR into `develop`: show what changed, what was
   and was not checked, and ask. On any other branch ask before each commit and push.
2. **When unsure.** Ask one short question with your recommendation first.
3. **Breaking changes.** The database schema and its migrations, the endpoints the live frontend calls, the settings on
   the servers, a new package or service. Say what breaks for whom and how you'd migrate, then wait.

Before editing, check `git status`: leave the user's own uncommitted work alone.

## Checks

```sh
cd frontend && npm ci && npm run lint && npm test && npm run build
docker compose up -d && cd backend/EzFit && dotnet test --solution EzFit.sln
```

GitHub runs the same on every pull request (`.github/workflows/check.yml`). Vitest covers the calculations in
`frontend/src/lib`, the backend tests go through the real API with a real PostgreSQL.

## Documentation

| File | For | Keep in sync when |
| :-- | :-- | :-- |
| `README.md` | everyone, English | a feature, a limit, a setting or a setup step changes |
| `CLAUDE.md` | Claude Code, English | architecture or rules change |

- The README has the same look in all the user's apps: centred header (icon, name, one bold line, badges), a note with
  the link to try it, pictures, then ✨ 🧱 🚀 🔁 📚 📁 🗺️ ⚠️ in this order; long text goes into `<details>`.
- Pictures come only from the demo, up to 200 KB each: `npm run screenshots` (`scripts/screenshots.mjs` says how), after
  a visible change.

## Working with the user

- Reply in Bulgarian, short. Code, comments, commits and docs in English.
- Report honestly what was verified and what was not.
- The repo is public: no keys, connection strings, personal data or private screenshots in it.
