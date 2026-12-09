# Анализ личного кабинета студента и степени унификации механик

Дата: 2026-03-14
Формат: read-only анализ, без правок кода

## Контекст

Уточнения, которые влияют на интерпретацию рисков:

- В системе один преподаватель, и он же администратор.
- Вход в аккаунт студента через impersonation на 15 минут является штатным сценарием.
- Журнал, расписание и аттестация уже переписывались в сторону единого механизма.
- Цель текущей работы: не наращивать отдельные островки логики, а добить консолидацию в один связный механизм.

Из этого следует:

- часть рисков по multi-teacher сценарию сейчас не продуктовые, а архитектурные;
- 15-минутный возврат из impersonation сам по себе не баг, но реализация всё равно важна как точка связности frontend/backend;
- оценивать кабинет надо не как отдельную фичу, а как read-side над общим учебным движком.

## Короткий вывод

Личный кабинет уже частично сидит на общем механизме, но ещё не стал полностью единым слоем.

Сильная сторона проекта:

- основные учебные сущности уже действительно связаны между собой через общие источники данных;
- ядро унификации уже существует в backend;
- самые важные вычисления идут не из ad hoc UI-логики, а из общих сервисов.

Слабая сторона проекта:

- read-side кабинета всё ещё местами собирается вручную и не везде использует один и тот же канонический смысл;
- frontend и backend местами разъехались по контрактам;
- тестовое покрытие вокруг реальных student-flow и CI-гейты заметно слабее, чем кажется по количеству тестовых файлов.

Итог:

- объединённый механизм уже есть;
- кабинет пока не полностью подчинён этому механизму;
- основная работа теперь не "придумать систему", а убрать последние швы между уже существующими частями.

## Что уже реально объединено

### 1. Учебное время и видимость

Базовая временная ось проекта уже общая:

- `Lesson` и связанное расписание питают видимость лабораторных;
- от расписания считаются дедлайны;
- контекст текущей пары участвует в постановке лабы в очередь на сдачу;
- аттестация опирается на тот же период и те же учебные сущности.

Ключевые точки:

- `backend/app/services/lab_visibility/service.py`
- `backend/app/services/lab_visibility/visibility_calculator.py`
- `backend/app/api/v1/endpoints/student/labs.py`
- `backend/app/services/attestation/student_score.py`

### 2. Журнал, submissions и зачёт лабораторных

Здесь унификация уже заметная:

- status в кабинете берётся не только из `Submission`;
- журнальная оценка имеет приоритет при определении факта зачёта;
- синхронизация submission -> journal уже является частью общего pipeline;
- аттестация потом использует этот же итог.

Ключевые точки:

- `backend/app/services/student_lab_service.py`
- `backend/app/services/submission_service.py`
- `backend/app/services/journal_grade_service.py`
- `backend/app/services/submission_journal_sync.py`
- `backend/app/services/attestation/lab_progress.py`

### 3. Аттестация как общий агрегат

Аттестация уже выглядит как единый расчётный слой:

- лабы;
- посещаемость;
- активность;
- transfer fallback;
- предметный scope;
- единые max/min thresholds.

Ключевые точки:

- `backend/app/api/v1/endpoints/student/attestation.py`
- `backend/app/services/attestation_service.py`
- `backend/app/services/attestation/student_score.py`
- `backend/app/services/attestation/subject_scope.py`
- `backend/app/services/transfer_service.py`

### 4. Сессии, устройства и impersonation

Контур безопасности тоже уже не полностью разрозненный:

- JWT + Redis session;
- device fingerprint;
- список активных сессий;
- устройства;
- impersonation с возвратом назад.

Ключевые точки:

- `backend/app/api/deps.py`
- `backend/app/services/session_service.py`
- `backend/app/api/v1/endpoints/user_sessions.py`
- `backend/app/api/v1/endpoints/user_devices.py`
- `backend/app/api/v1/endpoints/admin_impersonate.py`
- `frontend/src/lib/api/client.ts`

## Карта кабинета

### Frontend

- `/dashboard` — обзор
- `/dashboard/labs` — список лабораторных
- `/dashboard/labs/[id]` — детали лабораторной
- `/dashboard/attendance` — посещаемость
- `/dashboard/activities` — история баллов
- `/dashboard/settings` — профиль, уведомления, тема, безопасность

Ключевые файлы:

- `frontend/src/app/dashboard/layout.tsx`
- `frontend/src/components/dashboard/AceternitySidebar.tsx`
- `frontend/src/app/dashboard/page.tsx`
- `frontend/src/app/dashboard/labs/page.tsx`
- `frontend/src/app/dashboard/labs/[id]/page.tsx`
- `frontend/src/app/dashboard/attendance/page.tsx`
- `frontend/src/app/dashboard/activities/page.tsx`
- `frontend/src/app/dashboard/settings/page.tsx`

### Backend

Student API уже покрывает:

- профиль;
- посещаемость;
- лабы;
- аттестацию;
- активности;
- контакты;
- семестры;
- настройки уведомлений;
- объявления.

Ключевой mount:

- `backend/app/api/v1/endpoints/student/__init__.py`

## Главные швы, которые мешают считать всё единым механизмом

### 1. Контракт профиля уже разъехался между backend и frontend

Это сейчас один из самых прикладных разрывов.

Backend в student profile уже убрал прямую выдачу `telegram_id` и `vk_id` и отдаёт `has_telegram` / `has_vk`.
Frontend settings/security слой всё ещё ждёт старую форму профиля и строит UI привязок на полях, которых уже нет.

Это не абстрактная проблема архитектуры, а прямой разрыв единого механизма данных.

Точки:

- `backend/app/api/v1/endpoints/student/profile.py`
- `frontend/src/lib/api/types/student.ts`
- `frontend/src/app/dashboard/settings/components/SecurityTab.tsx`

### 2. Логика доступности лабораторных в списке и в сервисном слое не до конца одна и та же

Список лабораторных использует глобальный `prev_accepted`, а сервисная проверка работает subject-aware.

Даже если сейчас это не всегда взрывается продуктово, это явный признак того, что один и тот же смысл выражен двумя разными способами.

Точки:

- `backend/app/api/v1/endpoints/student/labs.py`
- `backend/app/services/student_lab_service.py`

### 3. Посещаемость в кабинете и посещаемость в аттестации считают не одно и то же

Student attendance endpoint и attestation attendance используют разный scope и разную интерпретацию статусов.

Следствие:

- студент может видеть одну картину посещаемости;
- аттестация будет считать по другой;
- после переводов между группами это особенно опасно.

Точки:

- `backend/app/api/v1/endpoints/student/attendance.py`
- `backend/app/services/attestation/student_score.py`
- `backend/app/services/attestation/attendance_calculator.py`

### 4. Источник истины по контактам преподавателя выглядит не до конца зафиксированным

`student/misc.py` читает преподавателя через группу, а рядом существует отдельная предметная привязка преподавателя.

С учётом того, что в системе один преподаватель-админ, это не срочная продуктовая авария.
Но для унификации это плохой сигнал: смысл "кто является преподавателем для студента" не выражен в одном каноническом месте.

Точки:

- `backend/app/api/v1/endpoints/student/misc.py`
- `backend/app/models/group.py`
- `backend/app/models/teacher_subject.py`

### 5. Read-side кабинета всё ещё собирается вручную

Сам backend уже имеет сильное общее ядро, но student endpoints местами остаются толстыми hand-written агрегациями.

Это видно по:

- `student/labs.py`
- `student/attendance.py`
- `student/misc.py`
- частично `student/activities.py`

То есть унификация ядра уже есть, но единый student read model ещё не оформлен как отдельный канонический слой.

### 6. Frontend не имеет единого source of truth для auth и student state

Сейчас одновременно живут:

- `useAuthStore`
- ручные запросы в `/users/me`
- ручные запросы в `/student/profile`
- кусочная загрузка данных по страницам

Это приводит к тому, что shell, login screen и settings живут слегка в разных моделях мира.

Точки:

- `frontend/src/stores/useAuthStore.ts`
- `frontend/src/hooks/useAutoLogin.ts`
- `frontend/src/app/dashboard/layout.tsx`
- `frontend/src/app/admin/layout.tsx`

### 7. Fingerprint/security pipeline на frontend не гарантирует идеальный порядок инициализации

Инициализация fingerprint асинхронная, но axios уже может начать отправлять запросы.

С учётом цели "всё собрать в единый механизм" это важный технический шов: безопасность уже централизована, но lifecycle ещё не полностью выровнен.

Точки:

- `frontend/src/components/FingerprintInitializer.tsx`
- `frontend/src/hooks/useFingerprint.ts`
- `frontend/src/lib/api/client.ts`
- `frontend/src/lib/fingerprint/index.ts`

### 8. Настройки и уведомления ещё не до конца сведены в один контур

Примеры:

- `NotificationsTab` живёт на своём fetch/put и игнорирует часть state из page;
- `NotificationBell` не связан напрямую с настройками уведомлений;
- `channel_web` выглядит скорее заготовкой, чем полноценным единым каналом.

Точки:

- `frontend/src/app/dashboard/settings/page.tsx`
- `frontend/src/app/dashboard/settings/components/NotificationsTab.tsx`
- `frontend/src/components/dashboard/NotificationBell.tsx`
- `backend/app/api/v1/endpoints/student/notifications.py`
- `backend/app/services/announcement_service.py`

## Что не считаю багом, но считаю техническим швом

### Impersonation на 15 минут

По продукту это ожидаемое поведение.

Но технически есть нюанс:

- frontend banner живёт от `localStorage` и cookie-флага;
- backend живёт от своей session/token логики.

То есть сценарий реализован, но не полностью выражен через один общий источник истины.

Точки:

- `frontend/src/components/dashboard/ImpersonationBanner.tsx`
- `backend/app/api/v1/endpoints/admin_impersonate.py`

### Доступ teacher/admin к `/student/*`

С учётом того, что преподаватель один и это же админ, это не выглядит как критичный продуктовый конфликт прямо сейчас.

Но как архитектурный шов это всё равно важно:

- boundary "student cabinet" не зафиксирован в коде явно;
- доступ определяется контекстом продукта, а не зависимостью уровня API.

Точки:

- `backend/app/api/v1/api.py`
- `backend/app/api/deps.py`

## Тесты и валидация

### Что уже неплохо прикрыто

Сильнее всего прикрыты:

- labs;
- attestation;
- auth/session/privacy;
- regression cases вокруг journal/submission sync.

### Главный пробел

Самые ценные backend regression suites лежат в `backend/app/tests`, но стандартный CI их нормально не подхватывает.

Плюс frontend unit tests почти не участвуют в реальном gate.

Это означает:

- знаний о сложных старых багах много;
- но обязательная валидация ещё не соответствует уровню сложности системы.

Точки:

- `backend/pyproject.toml`
- `.github/workflows/ci.yml`
- `frontend/package.json`

## Практический вывод для дальнейшей унификации

Если смотреть именно с позиции "собрать всё в один механизм", то основные направления такие:

1. Зафиксировать канонические контракты student read-side.
2. Убрать расхождения между кабинетом, журналом и аттестацией по одним и тем же данным.
3. Свести auth/session/profile/fingerprint к одному источнику истины на frontend.
4. Убрать дублирующую семантику в student endpoints и report-side helper-ах.
5. Сделать test/CI слой отражением реальной сложности этой системы.

## Приоритеты

### Высокий приоритет

- выровнять контракт student profile;
- выровнять правила lab availability;
- выровнять scope посещаемости между кабинетом и аттестацией;
- включить сильные regression suites в обязательный CI.

### Средний приоритет

- оформить единый student read model;
- унифицировать notifications/feed/settings;
- убрать рассинхрон auth-state на frontend;
- привести impersonation lifecycle к одному источнику истины.

### Низкий, но полезный приоритет

- формально зафиксировать student-only boundary на API;
- убрать остаточные product-следы старого разрозненного UI-state;
- дочистить типы и отказаться от ручного contract drift там, где это уже мешает.

## Итог

Проект уже не выглядит набором полностью несвязанных частей.

Самое важное:

- общая учебная ось уже есть;
- журнал, расписание, лабы и аттестация уже сильно связаны;
- главный объём работы сейчас не в создании нового механизма, а в устранении последних несовпадений между существующими слоями.

То есть состояние проекта лучше описывается так:

- не "всё разрознено";
- а "ядро уже объединено, но read-side и контракты ещё не доведены до той же степени целостности".
