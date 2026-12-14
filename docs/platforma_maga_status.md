# platforma_maga — Master Status Registry

> Single Source of Truth for active workstreams, cleanup backlog, and architectural invariants.
> Updated: 2026-12-09 (HEAD: `f0a2f18`)

## 1. Active Focus & Current Milestone

- **Current State:** Git checkpoint created (`278a111` journal semester window fix, `f0a2f18` `APP_MODE=local_teacher`). Codebase forensic audit completed.
- **Active Goal:** Align repository structure (`AGENTS.md`, `docs/`, `.gitignore`) and then systematically remove verified dead code, duplicates, and workspace clutter before new feature work.

## 2. Phase Breakdown & Task Checklist

### Phase 0: Baseline & Alignment
- [x] Fix journal semester window (`278a111`) and `APP_MODE=local_teacher` (`f0a2f18`) checkpointed in `master`
- [x] Run forensic audit of `backend/app/` and `frontend/src/` for dead code, duplicates, and clutter
- [x] Align `AGENTS.md`, `docs/`, `scratch/`, and `.gitignore` to `agents-md` + `zaikana-align`

### Phase 1: Safe Cleanup & Git Hygiene (Next)
- [ ] Anchor `/backup/` in `.gitignore` (already queued) and purge untracked workspace junk (`новые оценки.txt*`, `frontend/screenshots/`, `frontend/.next.backup.*`, `deploy/openapi_temp.json`, `output/`, `даты/`, `.playwright-mcp/`)
- [x] Backend safe dead-code removal: `backend/check_schedule.py`, `backend/scripts/create_attendance_table.py`, `backend/app/core/error_messages_example.py`, `backend/app/services/notification_service.py`, `backend/app/services/attestation/lab_slot_validator_batch.py`, `backend/app/api/v1/endpoints/admin_attendance.py`, dead functions in `backend/app/services/reports/labs_helpers.py` (`lab_slot_validator.py` kept — used by `test_lab_origin_resolution.py`)
- [x] Frontend standalone dead-code removal: 35 files + 4 empty dirs deleted (`editor-00/`, `BansTab.tsx`, `useJournalLessons.ts`, `attestation-period.ts`, `ActivityManagementSection` subtree, `LabScheduleAttachment.tsx`, `ComponentToggle`, `HorizontalRulePlugin`, `swipe-row.tsx`, `AttendanceHeatmap.tsx`, `useAutoSave.ts`, unused `components/ui/*`)
- [x] Frontend barrel-coupled & ghost cleanup: deleted `lib/api/works.ts`, `types/works.ts`, `rate-limit.ts`, `useNotificationStore.ts`, `admin/settings/*New.tsx`; cleaned `index.ts` barrels and removed 4 ghost API methods (`initializeSettings`, `uploadSolution`, `exportPdf`, `exportExcel`)
- [ ] Workspace root-owned & untracked junk cleanup: `sudo rm -rf frontend/.next` (root-owned stale types), `frontend/screenshots/`, `frontend/.next.backup.*`, `новые оценки.txt*`, `deploy/openapi_temp.json`, `output/`, `даты/`, `.playwright-mcp/`

### Phase 2: Legacy Stack & Duplication Consolidation
- [x] Backend Tier-1 dead routes removed: unmounted `admin_works`/`admin_work_submissions` in `api.py`, removed `PATCH /lab-settings` (`admin_labs/lab_settings.py` и `groups/settings.py`), `GET /lectures/grouped`, `GET /admin/schedule/conflicts`, `PATCH /grades/{grade_id}`, `GET /grades/max-allowed/{lesson_id}`, `GET /report/{code}/check` (`public_reports.py`), and 4 unused `admin_subjects.py` routes (kept `grades_bulk.py` & `DELETE /grades/{grade_id}` used by tests; `models/work*.py` kept until separate DB migration)
- [x] Consolidate `ScheduleParser` vs `SyncScheduleParser` (`_BaseScheduleParser` in `schedule_parser.py`), retire thin shims (`telegram_service.py`, `bot_service.py`, `attestation_service.py`), switch `BeautifulSoup` `"html.parser"` -> `"lxml"` (`html_parser.py:96`)
- [x] Frontend API & types: generated `schema.d.ts` (15961 lines from OpenAPI), deduplicated `/users/me*` into `lib/api/users.ts`, moved `lectures-api.ts` -> `lib/api/lectures.ts`, and moved remaining raw `api.*` calls from hooks/components into `lib/api/` (`journal.ts`, `feedback.ts`, `schedule-admin.ts`, `admin-operations.ts`)
- [x] Consolidate overlapping docs (`.kiro/`, `.specs/`, `.codex-planning/`, `md/`, `.codex/`) into `docs/specs/` (`student-registration-invite-codes.md`, `multi-subject-limitations.md`, `student-cabinet-unification.md`) and archived legacy docs to `backups/legacy_docs_archive_2026-12-09.tar.gz`

### Phase 3: Domain Workstreams (Priority: `APP_MODE=local_teacher`)
- [ ] Почасовая нагрузка (до 300 ак. ч/учебный год): учёт факт/план из расписания и журнала, контроль лимита и выгрузка табеля (`local_teacher`)
- [ ] Multi-subject `AttestationSettings` P2 tails (`GroupSubjectOfferingPolicy` already implemented for `LabSettings`; remaining: `expected_lessons_per_week`/weights, `get_current_semester_key()`, `student/bootstrap.py:78-87`)
- [ ] Close open review tails (`deadline-review`, `admin-playwright-risk-closure`)
- [ ] [Low Priority / Deferred] `APP_MODE=full`: proper student registration & invite-code FSM (`docs/specs/student-registration-invite-codes.md`)

## 3. Invariants, Taboos & Architecture Decisions

- **Dual App Mode (`APP_MODE`):** `full` (student cabinets + Telegram/VK bots + Celery/MinIO) and `local_teacher` (local teacher-only via `deploy/docker-compose.local.yml`). Keep mode boundaries cleanly separated.
- **No `Lab -> Work` Migration:** `Works` is legacy/unused; all lab grading lives in `Lab` / `LessonGrade` / `Submission`.
- **Deadline & Submission Coupling:** Centralize deadline logic in `deadline_engine` and status transitions in `Submission` sync layer; never duplicate ad-hoc date math.
- **Perf Reality:** Backend is I/O-bound; avoid Rust/Go FFI (`fast-anything`) unless a profiler proves pure CPU bottleneck. Prioritize `asyncio.to_thread` for sync crypto/Excel/dump calls and N+1 fixes.
