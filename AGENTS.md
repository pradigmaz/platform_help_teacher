# platforma_maga — Project Rules

> Local extension to global Zaikana rules (all global invariants apply in full).

## First Read

- `docs/platforma_maga_status.md` (Master Status Registry, Single Source of Truth)
- `.agents/handoff.md` (latest handoff block, if present)
- `.agents/docs/architecture-risks.md`, `verification.md`, `local-run.md`

## Package Manager

- Backend: `pip install -r backend/requirements.txt` (venv: `backend/venv`)
- Frontend: **npm** (`cd frontend && npm ci`, `npm run dev`, `npm test`)

## File-Scoped Commands

| Task | Command |
|------|---------|
| Backend lint | `cd backend && ./venv/bin/ruff check path/to/file.py` |
| Backend format | `cd backend && ./venv/bin/ruff format --check path/to/file.py` |
| Backend test | `cd backend && ./venv/bin/pytest -v --tb=short path/to/test_file.py` |
| Frontend typecheck | `cd frontend && npx tsc --noEmit` |
| Frontend lint | `cd frontend && npx eslint path/to/file.tsx` |
| Frontend unit test | `cd frontend && npm test -- path/to/file.test.tsx` |
| Frontend smoke | `cd frontend && npx playwright test path/to/spec.ts --config=playwright.config.ts` |

## Key Conventions & Boundaries

- Stack: Python 3.11 FastAPI (`backend/app`), SQLAlchemy/Alembic, Pydantic v2, Redis/Celery; Next.js 16, React 19, TypeScript (`frontend/src`).
- App Modes: `APP_MODE=full` (global with student cabinets & bots) vs `APP_MODE=local_teacher` (local teacher-only via `deploy/docker-compose.local.yml`). Keep mode boundaries intact.
- Do NOT migrate `Lab` to `Work` (`Works` stack is legacy/unused). Centralize deadlines in `deadline_engine` and transitions in `Submission` sync layer.
- Sensitive files (`backend/.env`, `deploy/.env*`, `backups/`, keys/logs) are read-only; never expose secrets.
- Workspace hygiene: durable docs in `docs/`, session notes in `docs/session-context/`, temp dumps/scripts in `scratch/` (gitignored). Line limits: soft 350 / hard 420 (cohesive parsers/schemas up to 800).

## Commit Attribution

AI commits MUST include:

```text
Co-Authored-By: Antigravity <noreply@example.com>
```
