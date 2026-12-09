# Yoopta Editor Pilot Checklist

Date: 2026-04-07
Status: Draft
Owner: Codex + project team

## Goal

Проверить, дает ли `Yoopta Editor` заметный UX-выигрыш в продукте без риска для текущего `Lexical`-стека и существующего контента.

Первый пилот:

- раздел `объявления`

Возможный второй этап:

- `debug reports` от студентов

## Why This Pilot

Основная мотивация не в смене библиотеки ради смены библиотеки, а в проверке продуктовой гипотезы:

- `Yoopta` визуально и UX-wise ближе к Notion/CMS-редактору
- block-based editing выглядит удобнее для контента с callout/code/media/sections
- готовность команды жить с upstream-багами и править их через pull request есть

## Non-Goals

На первом этапе не делаем:

- полную замену `Lexical` во всем проекте
- миграцию существующих `Lexical JSON` данных
- внедрение в лекции, лабы, вопросы, viewer для старого контента
- автоматический конвертер `Lexical -> Yoopta`
- массовый рефакторинг editor-инфраструктуры

## Pilot Principles

1. `Lexical` остается рабочим и untouched для текущих сущностей.
2. `Yoopta` внедряется как isolated content engine для нового узкого сценария.
3. Хранение, viewer, sanitization и editor считаются отдельными слоями.
4. Пилот считается успешным только при реальном UX-выигрыше, а не только при красивом демо.

## Recommended Scope

### Phase 1: Announcements

Почему именно `объявления`:

- низкий риск по данным
- короткий контент
- высокая отдача от block UX
- проще ограничить blast radius
- проще разрешить временные шероховатости редактора

### Phase 2: Student Debug Reports

Переходить только если Phase 1 успешен.

Плюсы:

- сильный fit для structured blocks
- код, скриншоты, шаги воспроизведения, environment, expected/actual

Риски:

- студенты быстро найдут edge-cases
- выше цена editor/viewer багов
- понадобится шаблонизация и более строгая валидация

## High-Level Architecture

### Recommended Model

Добавить отдельный тип контента, а не ломать существующий:

- `editor_engine: "lexical" | "yoopta"`
- `content_version`
- `content_json`

Минимальное правило:

- старые сущности остаются на `lexical`
- новые пилотные объявления могут использовать `yoopta`

### Required Boundaries

Нужно держать отдельно:

- editor component
- read-only viewer
- serialization/export
- sanitization
- API typing

## Pilot Checklist

## 0. Discovery

- [ ] Подтвердить точную сущность для пилота: `объявления`
- [ ] Выписать UX-сценарии редактора объявлений
- [ ] Зафиксировать список нужных блоков для MVP
- [ ] Проверить, какие блоки доступны из коробки в `Yoopta`, а какие придется дописывать
- [ ] Проверить зрелость `readOnly`-поведения и viewer-слоя под наш сценарий

### MVP Block Set

- [ ] paragraph
- [ ] heading
- [ ] list
- [ ] quote / callout
- [ ] code block
- [ ] image
- [ ] link
- [ ] divider

### Nice-to-Have

- [ ] tabs
- [ ] accordion
- [ ] embedded video
- [ ] advanced media controls

## 1. Data Contract

- [ ] Выделить отдельную схему хранения для `Yoopta`
- [ ] Не смешивать `Lexical SerializedEditorState` и `Yoopta` в одном неявном поле
- [ ] Добавить признак движка редактора в API или модели
- [ ] Описать versioning формата
- [ ] Подготовить fallback-поведение для unknown/unsupported blocks

### Hard Rule

Если storage-слой для `Yoopta` не изолирован, пилот не начинать.

## 2. Frontend Editor Integration

- [ ] Создать отдельный компонент вида `AnnouncementYooptaEditor`
- [ ] Не переиспользовать текущий `LectureEditor` как shared shell без необходимости
- [ ] Подключить только минимальный набор плагинов для MVP
- [ ] Поддержать autosave/manual save
- [ ] Поддержать empty state и placeholder
- [ ] Поддержать upload flow для media
- [ ] Проверить keyboard shortcuts

### UX Validation

- [ ] Редактор реально удобнее текущего решения для авторинга объявления
- [ ] Добавление блоков не требует “борьбы с UI”
- [ ] Drag-and-drop блоков не ломает фокус и selection

## 3. Read-Only Viewer

- [ ] Сделать отдельный `Yoopta` viewer для объявлений
- [ ] Не использовать editor в read-only как временную постоянную архитектуру без проверки рисков
- [ ] Проверить SSR/client boundaries
- [ ] Проверить корректный рендер code/image/link/list/callout
- [ ] Проверить graceful degradation для неизвестных блоков

### Acceptance

- [ ] Viewer стабилен на desktop
- [ ] Viewer стабилен на mobile
- [ ] Нет критических расхождений между editor и viewer

## 4. Security And Sanitization

- [ ] Описать новый sanitization contract именно под `Yoopta`
- [ ] Не переиспользовать `sanitize_lexical_content()` как будто форматы одинаковые
- [ ] Явно проверить URL/media/embed поля
- [ ] Явно определить, допускается ли raw HTML
- [ ] Запретить опасные protocol-based payloads

### Hard Rule

Пилот не выпускать, пока нет отдельного безопасного sanitation path для `Yoopta`.

## 5. Testing

- [ ] Unit tests для serialization / normalization
- [ ] Component tests для editor basic flows
- [ ] Smoke tests для create/edit/view announcement
- [ ] Проверка paste behavior
- [ ] Проверка drag-and-drop reorder
- [ ] Проверка media upload flow
- [ ] Проверка mobile layout

### Manual QA Scenarios

- [ ] Создать объявление с текстом, списком, кодом и картинкой
- [ ] Отредактировать существующее объявление
- [ ] Удалить блок в середине документа
- [ ] Переупорядочить 5+ блоков
- [ ] Вставить контент из markdown / rich text источника
- [ ] Проверить длинное объявление

## 6. Rollout Strategy

- [ ] Включать только под feature flag
- [ ] Ограничить pilot конкретной ролью или админ-разделом
- [ ] Сохранить быстрый rollback на старый editor
- [ ] Не переводить старые объявления автоматически
- [ ] Логировать editor crashes и save failures

### Rollback Condition

Откат обязателен, если:

- есть потеря данных
- viewer не совпадает с editor критично
- сохраняются частые bugs с selection/focus/dnd
- media flow нестабилен

## 7. Success Criteria

Пилот успешен, если одновременно выполняются все пункты:

- [ ] автору реально удобнее собирать объявление, чем в текущем подходе
- [ ] нет критических data-loss багов
- [ ] editor + viewer стабильно работают на реальном контенте
- [ ] support burden приемлем
- [ ] нет необходимости срочно переписывать backend под все сущности сразу

## Evaluation Questions After Pilot

- Насколько быстрее создается объявление?
- Насколько меньше трения при работе с блоками?
- Есть ли реальные UX-фичи, которые невозможно или слишком дорого делать на текущем `Lexical` слое?
- Сколько локальных патчей пришлось внести в `Yoopta`?
- Готовы ли мы сопровождать отдельный editor engine в кодовой базе?

## Decision Gate

После пилота принять одно из трех решений:

1. `Continue`
   `Yoopta` масштабируется на следующий bounded use-case.
2. `Contain`
   `Yoopta` остается только в объявлениях.
3. `Stop`
   Пилот закрывается, `Lexical` остается основным редактором.

## Backlog Ideas After MVP

- Resize image/video через drag handles прямо в редакторе
- Более богатые media blocks
- Announcement templates
- Structured debug report blocks
- Upstream fixes и pull requests в `Yoopta`

## Recommended Next Step

Сделать не миграцию, а технический spike на `объявлениях`:

- отдельный editor component
- отдельный viewer
- отдельный storage contract
- feature flag
- 1 короткий end-to-end сценарий сохранения и просмотра
