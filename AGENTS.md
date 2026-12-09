# Project Agent Notes

Project-local router for `platforma_maga`. Global Codex policy wins.

## First Read

1. Read `.agents/handoff.md` latest block if present.
2. Read `.codex/project-map/index.md`.
3. Read `.codex/project-map/00-overview.md`, `.codex/project-map/50-worklog.md`, `.codex/project-map/30-changes.md`.
4. For coding, inspect touched modules directly.

## Package Manager

- Backend: `pip install -r backend/requirements.txt`.
- Frontend: use **npm**: `cd frontend && npm ci`, `npm run dev`, `npm test`.

## File-Scoped Commands

| Task | Command |
|------|---------|
| Backend lint file | `cd backend && ruff check path/to/file.py` |
| Backend format check file | `cd backend && ruff format --check path/to/file.py` |
| Backend test file | `cd backend && pytest -v --tb=short path/to/test_file.py` |
| Backend test case | `cd backend && pytest -v --tb=short path/to/test_file.py::test_name` |
| Frontend lint file | `cd frontend && npx eslint path/to/file.tsx` |
| Frontend unit test file | `cd frontend && npm test -- path/to/test_file.test.tsx` |
| Frontend smoke spec | `cd frontend && npx playwright test path/to/spec.ts --config=playwright.config.ts` |

## Key Conventions

- Backend: Python 3.11 FastAPI in `backend/app`; SQLAlchemy/Alembic; Pydantic v2; Redis/Celery; Telegram/VK integrations.
- Frontend: Next.js 16, React 19, TypeScript, Vitest, Playwright, Radix/lucide in `frontend/src`.
- Deploy: Docker Compose/nginx/VPS scripts in `deploy/`; CI/CD in `.github/workflows/`.
- App Modes: `APP_MODE=full` (глобальный режим со студенческими ЛК и ботами) и `APP_MODE=local_teacher` (чисто локальный режим преподавателя без ЛК студентов, ботов и VPS; запуск через `deploy/docker-compose.local.yml`).
- Specs/history: `.kiro/`, `md/`, `docs/`, `.codex/project-map/`.
- Hot paths/invariants: see `.agents/docs/architecture-risks.md`.
- Verification gates: see `.agents/docs/verification.md`.
- Local run: see `.agents/docs/local-run.md`.

## Sensitive Files

- Treat `backend/.env`, `deploy/.env*`, backup material, logs, token/key files as read-only unless user asks exact safe edit.
- Do not paste secrets or real credential values into docs, tests, commits, or final responses.

## Project Notes

- Keep one live task file per active workstream under `.codex/project-map/tasks/`.
- Keep reusable solved-task notes under `.agents/docs/solutions/`.
- Keep `AGENTS.md` short. Move volatile details to `.agents/docs/` or `.codex/project-map/tasks/`.
- Project-map refresh command: unknown/not found locally; do not invent.

## Commit Attribution

AI commits MUST include agent attribution, e.g.:

```text
Co-Authored-By: Codex <noreply@example.com>
```

