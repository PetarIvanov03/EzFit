# EzFit

Personal fitness tracker: meals, workouts and sleep from free text or a screenshot.
`README.md` has the architecture, the design decisions, the settings and the known limitations. Read it first.

Planning documents are kept outside this repo. If they are available in the session, follow them; never copy personal data here.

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
- Open PRs only into `develop`, and only after the user has tested the work. The user reviews and merges.
- Merges into `main` use merge commits (no squash), so `main` and `develop` stay comparable.
- Never force-push and never use `--no-verify` (deny rules in `.claude/settings.json`).

## Ask first (always)

1. **Commit and push.** Never on your own. Show what changed, propose a commit message (subject ≤ 60 chars,
   imperative, body = what & why) and ask. Push only your own `feature/*`, `hotfix/*` or `experiment/*` branch.
2. **When unsure.** Ask one short question with your recommendation first.
3. **Breaking changes.** The database schema and its migrations, the endpoints the live frontend calls, the settings on
   the servers, a new package or service. Say what breaks for whom and how you'd migrate, then wait.

Before editing, check `git status`: leave the user's own uncommitted work alone.

## Checks

```sh
cd frontend && npm ci && npm run lint && npm test && npm run build
dotnet build backend/EzFit/EzFit.sln
```

GitHub runs the same on every pull request (`.github/workflows/check.yml`). Vitest covers the calculations
in `frontend/src/lib`; the backend has no tests yet.

> [!IMPORTANT]
> The backend run locally uses the database of the live app (README, "Known limitations"). Don't start it, and don't run
> `dotnet ef database update`, without asking.

## Working with the user

- Reply in Bulgarian, short. Code, comments, commits and docs in English.
- Report honestly what was verified and what was not.
- The repo is public: no keys, connection strings, personal data or private screenshots in it.
