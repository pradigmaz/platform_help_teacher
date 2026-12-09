# Групповые приветственные коды — Анализ и план

## Текущее состояние

### Существующие типы кодов:
1. **Персональный invite_code** (User.invite_code) — 8 символов, уникальный для каждого студента
2. **Код группы** (Group.code) — до 20 символов, например "IS-24-TEST"

### Текущая логика бота (`telegram_service.py`):
```
/start CODE → 
  1. Ищем User по invite_code (персональный код)
     → Привязываем Telegram к существующему студенту
  2. Ищем Group по code (код группы)
     → Создаём нового студента с ФИО из Telegram
```

### Проблема:
При использовании **кода группы** бот берёт ФИО из Telegram-профиля (`full_name`), а не запрашивает у студента. Это приводит к некорректным данным (ники вместо реальных ФИО).

---

## Требуемая логика

### Сценарий: Студент вводит код группы

```
1. /start GROUP_CODE
2. Бот: "Введите ваше ФИО (точно как в списке группы)"
3. Студент: "Иванов Иван Иванович"
4. Бот проверяет:
   a) Есть ли такой студент в группе (User с group_id и full_name)?
      → ДА: привязываем social_id
      → НЕТ: "❌ Студент не найден. Проверьте правильность написания ФИО."
   b) Уже привязан к другому Telegram?
      → "❌ Этот студент уже привязан к другому аккаунту."
```

---

## План реализации

### 1. Добавить FSM (Finite State Machine) для диалога

**Файл:** `backend/app/bots/states.py` (новый)
```python
from aiogram.fsm.state import State, StatesGroup

class RegistrationStates(StatesGroup):
    waiting_for_full_name = State()
```

### 2. Добавить хранение контекста в Redis

**Ключ:** `tg_reg:{social_id}` → `{"group_id": "uuid", "step": "waiting_name"}`
**TTL:** 10 минут

### 3. Модифицировать telegram_service.py

```python
async def process_start_command(...):
    if args:
        code = args.strip().upper()
        
        # 1. Персональный код — без изменений
        user = await find_by_invite_code(code)
        if user:
            return await link_telegram_to_user(user, social_id)
        
        # 2. Код группы — запускаем диалог
        group = await find_group_by_code(code)
        if group:
            await save_registration_context(social_id, group.id)
            return "📝 Введите ваше ФИО (точно как в списке группы):"
        
        return "❌ Код не найден."
```

### 4. Добавить обработчик ввода ФИО

**Файл:** `backend/app/bots/telegram_bot.py`
```python
@router.message(RegistrationStates.waiting_for_full_name)
async def process_full_name(message: types.Message, state: FSMContext):
    full_name = message.text.strip()
    context = await get_registration_context(message.from_user.id)
    
    # Поиск студента в группе
    student = await find_student_in_group(context['group_id'], full_name)
    
    if not student:
        return await message.answer(
            "❌ Студент с таким ФИО не найден в группе.\n"
            "Проверьте правильность написания и попробуйте снова:"
        )
    
    if student.social_id and student.social_id != message.from_user.id:
        await state.clear()
        return await message.answer("❌ Этот студент уже привязан к другому Telegram.")
    
    # Привязка
    student.social_id = message.from_user.id
    await state.clear()
    return await message.answer(f"🎉 Привязка успешна! Вы: {student.full_name}")
```

### 5. Функция поиска студента (нечёткий поиск)

```python
async def find_student_in_group(db, group_id: UUID, full_name: str) -> User | None:
    # Нормализация: убираем лишние пробелы, приводим к нижнему регистру
    normalized = ' '.join(full_name.lower().split())
    
    result = await db.execute(
        select(User).where(
            User.group_id == group_id,
            func.lower(func.trim(User.full_name)) == normalized
        )
    )
    return result.scalar_one_or_none()
```

---

## Файлы для изменения

| Файл | Действие |
|------|----------|
| `backend/app/bots/states.py` | Создать (FSM states) |
| `backend/app/bots/telegram_bot.py` | Добавить FSM, обработчик ФИО |
| `backend/app/services/telegram_service.py` | Рефакторинг логики кодов |
| `backend/app/core/redis.py` | Добавить функции для контекста регистрации |

---

## Альтернативный вариант (без FSM)

Использовать Redis для хранения состояния и проверять в каждом сообщении:

```python
@router.message()
async def handle_any_message(message: types.Message):
    context = await get_registration_context(message.from_user.id)
    if context and context.get('step') == 'waiting_name':
        return await process_full_name_input(message, context)
```

**Плюсы:** Проще, не требует FSM
**Минусы:** Менее структурировано

---

## Оценка трудозатрат

- FSM + Redis контекст: ~2-3 часа
- Тестирование: ~1 час
- Итого: ~4 часа
