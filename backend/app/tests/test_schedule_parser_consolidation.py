"""Tests for ScheduleParser and SyncScheduleParser consolidation."""

from datetime import date
from unittest.mock import AsyncMock, patch

import pytest

from app.services.html_parser import ParsedLesson
from app.services.schedule_parser import (
    ScheduleParser,
    SyncScheduleParser,
    _BaseScheduleParser,
    get_parser,
    get_parser_sync,
    schedule_parser,
)


def _make_lesson(
    lesson_date: date,
    lesson_number: int = 1,
    groups: list[str] | None = None,
    subgroup: int | None = None,
    subject: str = "Math",
) -> ParsedLesson:
    return ParsedLesson(
        date=lesson_date,
        lesson_number=lesson_number,
        groups=groups or ["ИС-21"],
        subgroup=subgroup,
        subject=subject,
        lesson_type="Лекция",
        room="101",
    )


def test_parsers_inherit_from_base_schedule_parser():
    assert issubclass(ScheduleParser, _BaseScheduleParser)
    assert issubclass(SyncScheduleParser, _BaseScheduleParser)
    assert isinstance(schedule_parser, ScheduleParser)


@pytest.mark.asyncio
async def test_compatibility_exports():
    assert await get_parser() is schedule_parser
    assert isinstance(get_parser_sync(), SyncScheduleParser)


@pytest.mark.parametrize("parser_cls", [ScheduleParser, SyncScheduleParser])
def test_deduplicate_by_date_lesson_groups_subgroup(parser_cls):
    parser = parser_cls()
    d = date(2026, 2, 10)
    lessons = [
        _make_lesson(d, 1, ["ИС-21", "ИС-22"], 1, subject="First"),
        _make_lesson(d, 1, ["ИС-21", "ИС-22"], 1, subject="Duplicate"),
        _make_lesson(d, 1, ["ИС-21", "ИС-22"], 2, subject="OtherSubgroup"),
        _make_lesson(d, 2, ["ИС-21", "ИС-22"], 1, subject="OtherLesson"),
        _make_lesson(d, 1, ["ИС-21"], 1, subject="OtherGroups"),
    ]

    result = parser._deduplicate(lessons)

    assert len(result) == 4
    assert result[0].subject == "First"
    assert [lesson.subject for lesson in result] == [
        "First",
        "OtherSubgroup",
        "OtherLesson",
        "OtherGroups",
    ]


@pytest.mark.asyncio
async def test_async_parse_range_filters_by_date_bounds():
    parser = ScheduleParser()
    start = date(2026, 2, 10)
    end = date(2026, 2, 12)
    sample_lessons = [
        _make_lesson(date(2026, 2, 9), 1),
        _make_lesson(date(2026, 2, 10), 1),
        _make_lesson(date(2026, 2, 12), 2),
        _make_lesson(date(2026, 2, 13), 1),
    ]

    with (
        patch.object(parser, "fetch_schedule", new=AsyncMock(return_value="<html></html>")),
        patch.object(parser, "parse_html", return_value=sample_lessons),
    ):
        result = await parser.parse_range("Иванов", start, end)

    assert [lesson.date for lesson in result] == [date(2026, 2, 10), date(2026, 2, 12)]


def test_sync_parse_range_filters_by_date_bounds():
    parser = SyncScheduleParser()
    start = date(2026, 2, 10)
    end = date(2026, 2, 12)
    sample_lessons = [
        _make_lesson(date(2026, 2, 9), 1),
        _make_lesson(date(2026, 2, 10), 1),
        _make_lesson(date(2026, 2, 12), 2),
        _make_lesson(date(2026, 2, 13), 1),
    ]

    with (
        patch.object(parser, "fetch_schedule", return_value="<html></html>"),
        patch.object(parser, "parse_html", return_value=sample_lessons),
    ):
        result = parser.parse_range("Иванов", start, end)

    assert [lesson.date for lesson in result] == [date(2026, 2, 10), date(2026, 2, 12)]
