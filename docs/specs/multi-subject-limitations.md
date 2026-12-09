# Аудит ограничения single-subject конфигурации

## Статус

- Дефект архитектуры подтверждён по коду.
- В этом проходе исправляются только быстрые баги семестровой/attestation-привязки.
- Полноценный переход на per-subject / per-offering настройки здесь не делается.

## Что именно сломано концептуально

Система уже хранит занятия, семестровые назначения и часть экзаменационной логики на уровне `group + subject + semester`, но ключевые учебные пороги по лабам и аттестации до сих пор глобальные. Из-за этого платформа фактически предполагает один общий профиль предмета на группу/семестр:

- одинаковое общее число лаб;
- одинаковые пороги для 1 и 2 аттестации;
- одинаковая логика допуска к автомату;
- те же глобальные ограничения потом протаскиваются в student/admin расчёты.

Для кейса вида `Тестирование ИС = 10 лаб`, `Информатика = 15 лаб` текущая модель даёт неверные ожидания хотя бы в одной из дисциплин.

## Подтверждённые факты по коду

### 1. Лабы настроены глобально, не по предмету

- `backend/app/models/lab_settings.py:25-33`
  - одна запись `LabSettings` с глобальными `labs_count`, `automatic_enabled`, `automatic_places`, `default_max_grade`.
- `backend/app/services/lab_settings_service.py:34-49`
  - изменение `labs_count` синхронизируется как общая настройка.
- `frontend/src/app/admin/labs/components/SettingsDialog.tsx:58-103`
  - UI прямо редактирует «Общее количество лабораторных» и общую квоту автоматов.

Следствие: число лабораторных не может различаться между предметами.

### 2. Настройки аттестации тоже глобальные, а не по предмету/назначению

- `backend/app/models/attestation_settings.py:57-99`
  - `labs_count_first`, `labs_count_second` и прочие пороги хранятся в одной сущности `AttestationSettings` на тип аттестации.
- `backend/app/models/attestation_settings.py:131-178`
  - период аттестации считается глобально из `period_start_date` / `period_end_date` / `semester_start_date`.
- `backend/app/services/attestation/lab_count_sync.py:41-45,96-101`
  - числа лаб для аттестации синхронизируются как единые значения.

Следствие: 1-я и 2-я аттестация сейчас не поддерживают разные требования по разным дисциплинам.

### 3. Student-side progress уже использует offering-specific расчёт, но питается глобальными числами

- `backend/app/services/attestation/student_lab_progress_plan.py:24-43`
  - student plan собирает пороги на основе глобального `total_labs` и общих требований.
- `backend/app/services/attestation/student_automatic_progress.py:34-58`
  - автомат резолвится через offering, но число мест и флаг включения автомата остаются глобальными.

Следствие: offering-aware часть уже есть, но бизнес-числа для неё ещё не разрезаны по предмету.

### 4. Attestation/student/admin поверхности уже знают про несколько предметов, но только через ручной выбор

- `backend/app/api/v1/endpoints/student/bootstrap.py:74-85`
  - если у студента несколько предметов, bootstrap отдаёт ошибку «Для расчёта аттестации нужно выбрать предмет».
- `backend/app/api/v1/endpoints/student/attestation.py`
  - student attestation принимает `subject_id`.
- `backend/app/api/v1/endpoints/admin_attestation/view.py`
  - при нескольких предметах UI/view вынуждены выбирать предмет.
- `backend/app/api/v1/endpoints/admin_attestation/calculation.py:130-165`
  - групповой/all-students расчёт всё ещё завязан на `subject_id`.

Следствие: система уже знает о мультипредметности, но не умеет жить без ручного narrowing, потому что базовая конфигурация не предметная.

### 5. Расписание и семестровые назначения уже живут в модели `group + subject + semester`

- `backend/app/models/group_subject_offering.py`
  - есть отдельное семестровое назначение предмета.
- `backend/app/services/schedule_offering_resolution.py`
  - schedule/lesson writes опираются на `offering_id`.
- `backend/app/services/lesson_generator.py`
  - генерация занятий использует `subject_id`/`offering_id` из расписания.

Следствие: нижний слой partly ready к per-subject/per-semester логике, но верхние настройки ей не соответствуют.

## Что исправляется в этом проходе

### Быстрые баги

- Аттестационный subject scope переводится с `current semester` на реальный период `AttestationSettings.get_effective_period()`.
- Явный `offering_id` в расписании и занятиях больше не может ссылаться на другой семестр относительно даты занятия.
- Предметные элементы расписания больше не могут растягиваться через границу семестра.
- Генератор занятий перестаёт слепо копировать stale `offering_id` из расписания, если по дате нужен уже другой offering.

### Что это не решает

- Не появляется отдельный `labs_count` по каждому предмету.
- Не появляются отдельные пороги `first/second attestation` по каждому предмету.
- Не появляется отдельный допуск к автомату/экзамену по каждому предмету.
- Не появляется per-subject admin UI для настройки этих правил.

## Что нужно для нормального исправления

Нужен отдельный redesign с миграцией данных и явным решением по источнику правды.

Минимально придётся определить:

- где живут предметные учебные пороги:
  - на `subject`;
  - на `group_subject_offering`;
  - или в отдельной `offering_attestation_policy`;
- как хранить по предмету:
  - общее число лаб;
  - required labs для 1-й аттестации;
  - cumulative required labs для 2-й аттестации;
  - правила допуска к автомату;
  - правила допуска к экзамену;
- как мигрировать текущие глобальные значения без ломки существующей БД и UI;
- как пересчитать student/admin read-модели, чтобы они работали без ручного выбора предмета там, где нужен агрегат по текущему семестру.

## Риски, если оставить как есть

- неверные пороги сдачи по предметам с отличающимся числом лаб;
- ложные решения по автомату и экзамену;
- ручной выбор предмета будет маскировать архитектурный дефект, а не решать его;
- дальнейшие правки в аттестации/дедлайнах/лабораторных начнут расходиться ещё сильнее.

## Вывод

Сейчас платформа не «не до конца поддерживает несколько предметов», а хранит несколько предметов поверх модели, которая продолжает считать базовые учебные нормы глобальными. Быстрые баги по семестрам и stale offering закрыть можно и нужно сразу. Полная корректность для мультипредметного сценария требует отдельного дизайна и миграционного прохода.

## Deep Dive: source-of-truth, breakpoints, minimum redesign

### 1. Реальные source-of-truth слои по коду

- `lab_settings` остаётся singleton-like глобальным источником для lab/automatic порогов.
  - `backend/app/models/lab_settings.py:19-33` хранит один набор `labs_count`, `automatic_enabled`, `automatic_places`, `grading_scale`, `default_max_grade` без `subject_id`, `group_id` или `offering_id`.
  - `backend/app/services/lab_settings_service.py:20-30` читает `select(LabSettings).limit(1)`, а `:32-54` создаёт/обновляет одну запись и при смене `labs_count` триггерит общую синхронизацию.
  - `backend/app/api/v1/endpoints/admin_labs/lab_settings.py:14-43` публикует это как глобальный admin contract.
  - Почему это доказательство: runtime не имеет ключа, по которому число лаб или автомат могут различаться между предметами/offerings.

- `attestation_settings` остаётся singleton-like глобальным источником для attestation порогов и части scoring policy.
  - `backend/app/models/attestation_settings.py:37-49` фиксирует `UniqueConstraint("attestation_type")`; у строки нет `subject_id`, `group_id`, `offering_id`.
  - `backend/app/models/attestation_settings.py:57-87` хранит `labs_count_first`, `labs_count_second`, веса, attendance/activity коэффициенты и периодные даты в этой же глобальной сущности.
  - `backend/app/services/attestation/settings.py:69-89` и `:91-149` читают/создают/обновляют настройки только по `attestation_type`.
  - `backend/app/api/v1/endpoints/admin_attestation/settings.py:32-73` публикует это как глобальный admin contract.
  - Почему это доказательство: расчёт может быть subject-aware, но сами нормы для расчёта выбираются только по типу аттестации.

- Offering-aware слой уже существует и уже является runtime identity для multi-subject поверхностей.
  - `backend/app/models/group_subject_offering.py:24-48` задаёт каноническую связку `group_id + subject_id + semester` и уже хранит `final_control_type` и exam-prep привязку.
  - `backend/app/models/automatic_pass_refusal.py:14-35` хранит отказ от автомата на уровне `offering_id + student_id`, а не глобально.
  - `backend/app/models/exam_question_bank.py:15-24` хранит банк вопросов по `subject_id + semester`, а offering только ссылается на него.
  - `backend/app/models/schedule.py:71-77` и `backend/app/models/lesson.py:46-55` уже содержат `offering_id`.
  - `backend/app/services/schedule_offering_resolution.py:41-76` и `:130-146` валидируют соответствие `offering_id` дате занятия и запрещают предметному расписанию пересекать границу семестра.
  - Почему это доказательство: нижний слой уже живёт в модели offering, но policy-слой выше всё ещё глобальный.

- Скрытая точка правды для semester lookup всё ещё завязана на глобальную FIRST attestation config.
  - `backend/app/crud/crud_group_subject_offering.py:22-37` вычисляет `get_current_semester_key()` через `AttestationSettings.semester_start_date` для `FIRST`.
  - `backend/app/services/reports/semester_helpers.py:17-24` и `:57-79` делают то же для report/read-model слоя.
  - Почему это важно: даже offering-aware lookup частично зависит от глобальной attestation конфигурации.

### 2. Точные breakpoints, где single-subject протаскивается в multi-subject runtime

- Student attestation и dashboard уже принимают `subject_id`, но lab/automatic thresholds подмешиваются из глобалей.
  - `backend/app/api/v1/endpoints/student/attestation.py:51-86` всегда берёт `AttestationType.FIRST` настройки плюс глобальный `lab_settings`, затем строит `lab_progress_plan`.
  - `backend/app/api/v1/endpoints/student/bootstrap.py:74-87` при нескольких предметах возвращает ошибку `"Для расчёта аттестации нужно выбрать предмет"`, то есть UI вынужден вручную сужать scope вместо того, чтобы иметь предметную политику по умолчанию.
  - Почему это breakpoint: subject selection уже есть, но policy selection по subject/offering ещё нет.

- Automatic queue считается по offering, но питается глобальными `total_labs` и `automatic_places`.
  - `backend/app/services/attestation/automatic_queue.py:121-151` резолвит конкретный offering, а `:204-229` считает очередь по `offering.subject_id`.
  - `backend/app/api/v1/endpoints/admin_subject_offerings.py:76-91` загружает `automatic_enabled`, `automatic_places`, `total_labs` из глобального `lab_settings`.
  - `backend/app/api/v1/endpoints/admin_subject_offerings.py:124-153` затем строит offering-specific queue на этих глобальных числах.
  - Почему это breakpoint: control plane offering-specific, но конфиг queue shared для всех дисциплин.

- Attestation score subject-aware по данным, но global по порогам и весам.
  - `backend/app/services/attestation/student_score.py:61-67` сначала загружает глобальный `settings` по `attestation_type`, потом только резолвит subject scope.
  - `backend/app/services/attestation/subject_scope.py:78-104` разрешает один предмет или требует явный `subject_id`, если их несколько.
  - `backend/app/models/attestation_settings.py:95-99` и `:127-129` делают `labs_required` и `min_passing_points` функцией только `attestation_type`.
  - Почему это breakpoint: read-path фильтрует lessons/attendance по `subject_id`, но policy-path остаётся общим.

- Reports и public read models сидят на тех же глобальных настройках.
  - `backend/app/services/reports/group_report_collector.py:57-77` и `:178-215` берут `AttestationService.get_or_create_settings(att_type)` и дальше лишь подставляют `subject_id`.
  - `backend/app/services/reports/student_detail_collector.py:52-70` и `:159-163` используют тот же global `settings` и static `min_passing_points`.
  - `backend/app/services/reports/labs_helpers.py:34-40` в legacy helper вообще подхватывает `FIRST` attestation settings как источник общего числа лаб.
  - Почему это breakpoint: даже если student/admin surfaces починить, public/report слой останется single-subject без отдельного переноса.

- Явного хранилища exam admission threshold в repo сейчас нет.
  - Поиск по backend не нашёл отдельного поля/таблицы для "допуска к экзамену".
  - Ближайшие реальные threshold-поверхности сейчас: static `AttestationSettings.get_min_passing_points()` в `backend/app/models/attestation_settings.py:127-129` и derived `automatic_extra_required` в `backend/app/services/attestation/student_lab_progress_plan.py:22-35`.
  - Почему это важно: если продукту нужен per-offering допуск к экзамену, это не перенос старого поля, а добавление новой конфигурационной сущности/поля.

### 3. Что говорит миграционная история

- Глобализация была осознанной.
  - `backend/alembic/versions/011_global_attestation_settings.py:19-36` удаляет `group_id` из `attestation_settings` и оставляет уникальность только по `attestation_type`.

- Попытка лечить проблему через semester-global поля уже была и была отменена.
  - `backend/alembic/versions/092_add_semester_lab_settings.py:18-43` добавляла `labs_count_semester_1/2` и `automatic_labs_semester_1/2` в ту же глобальную `lab_settings`.
  - `backend/alembic/versions/093_drop_semester_lab_settings.py:18-23` удаляет эти поля уже в следующем миграционном шаге.
  - Вывод: второй заход в стиле "ещё одна глобальная таблица, но чуть более детальная" с высокой вероятностью повторит тот же тупик.

- Offering-aware фундамент появился позже и уже стабильно расширяется.
  - `backend/alembic/versions/095_add_group_subject_offerings_and_automatic_refusals.py:29-148` создаёт `group_subject_offerings` и `automatic_pass_refusals`.
  - `backend/alembic/versions/098_add_offering_scope_to_schedule_and_lessons.py:36-64` протаскивает `offering_id` в `schedule_items` и `lessons`.
  - `backend/alembic/versions/099_add_exam_prep_questions_to_group_subject_offerings.py:18-22` и `100_add_exam_question_banks.py:43-106` уводят exam-prep в offering/subject+semester слой.
  - Вывод: redesign должен опираться на offering, а не бороться с ним.

### 4. Минимальная redesign-поверхность

- Рекомендованный minimum: отдельная 1:1 policy-сущность на offering, а не перенос на `Subject`.
  - Причина против `Subject`: `Subject` не кодирует `group` и `semester`, тогда как repo уже хранит экзамены, расписание и automatic refusals на `group_subject_offering`.
  - Причина не раздувать сразу `GroupSubjectOffering`: туда уже положены identity-поля и exam metadata; прямое добавление всего policy-набора смешает identity и mutable scoring/config responsibility.

- Практический минимум по данным, который действительно закрывает текущий gap:
  - `offering_id` unique FK на `group_subject_offerings`
  - `total_labs`
  - `automatic_enabled`
  - `automatic_places`
  - `labs_count_first`
  - `labs_count_second`
  - явные поля для exam admission threshold, если продукт их реально требует

- Что можно не переносить в phase 1 без прямого бизнес-требования:
  - `semester_start_date`, если учебный календарь по-прежнему общий на весь инстанс
  - static grade scale / `20/40/70`, если они действительно нормативно одинаковы для всех дисциплин
  - расширенные веса и коэффициенты (`labs_weight`, `attendance_weight`, `grade_4_coef` и т.п.), если цель сейчас именно убрать single-subject threshold bug, а не сделать полностью кастомные scoring schemes

- Минимальные runtime read-paths, которые придётся перевести на новую policy:
  - `backend/app/api/v1/endpoints/student/attestation.py`
  - `backend/app/api/v1/endpoints/student/bootstrap.py`
  - `backend/app/api/v1/endpoints/admin_subject_offerings.py`
  - `backend/app/services/attestation/student_score.py`
  - `backend/app/services/attestation/automatic_queue.py`
  - `backend/app/services/reports/group_report_collector.py`
  - `backend/app/services/reports/student_detail_collector.py`
  - `backend/app/services/reports/labs_helpers.py`

### 5. Риск-рейтинг

- `P1` Неверные student/admin/public решения при разных дисциплинах.
  - Доказательство: queue и attestation уже subject-aware по данным, но thresholds shared.
  - Последствие: одинаковые `total_labs`, `automatic_places`, `labs_count_first/second` применяются к разным дисциплинам одной группы.

- `P1` Изменение одной глобальной настройки меняет все offerings сразу.
  - Доказательство: `lab_settings_service.update_lab_settings()` и `AttestationSettingsManager.update_settings()` не имеют offering filter.
  - Последствие: админ не может безопасно поправить один предмет, не затронув остальные.

- `P2` Неполный перенос сломает report/read-model surfaces даже после починки student/admin path.
  - Доказательство: report collectors и semester helpers читают те же глобальные настройки.

- `P2` Повторный уход в semester-global redesign почти наверняка даст новый тупик.
  - Доказательство: `092` добавила semester-global поля, `093` их сразу же убрала, а позже платформа всё равно ушла в offering-aware модель.

- `P2` Скрытая зависимость offering lookup от `FIRST.semester_start_date`.
  - Доказательство: `crud_group_subject_offering.get_current_semester_key()` и report semester helpers.
  - Последствие: миграция policy-слоя должна явно решить, остаётся ли календарь глобальным или появляется новый источник semester truth.

### 6. Варианты редизайна

- `Option A — recommended minimum`: `offering_study_policy` / `offering_attestation_policy` 1:1 с `group_subject_offerings`.
  - Плюсы: совпадает с текущей runtime identity; даёт narrow migration; позволяет legacy fallback на старые глобали.
  - Минусы: новая таблица и новый loader layer.

- `Option B — fastest but dirtier`: добавить policy-поля прямо в `group_subject_offerings`.
  - Плюсы: меньше join-слоёв и проще первый rollout.
  - Минусы: быстро распухнет модель offering; смешаются identity, exam-prep metadata и scoring policy.

- `Option C — subject defaults + offering override`.
  - Плюсы: полезно, если реально нужна массовая типовая настройка по дисциплине.
  - Минусы: это уже не minimum redesign; появятся template inheritance, override semantics и более тяжёлый admin UX.

- Текущая рекомендация по repo evidence:
  - Не переносить authoritative thresholds на `Subject`.
  - Не делать ещё один semester-global retrofit.
  - Делать per-offering policy с backfill из текущих глобальных значений и временным fallback на legacy `lab_settings` / `attestation_settings`.
