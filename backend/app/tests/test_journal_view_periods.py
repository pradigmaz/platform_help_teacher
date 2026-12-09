from datetime import date

from app.api.v1.endpoints.journal.periods import (
    resolve_journal_period_from_settings,
    resolve_journal_semester_end_from_settings,
)
from app.api.v1.endpoints.journal.view import _semester_range
from app.models.attestation_settings import AttestationSettings, AttestationType


def test_journal_spring_semester_with_custom_start_uses_calendar_semester_end() -> None:
    assert _semester_range(2025, 2, date(2026, 1, 12)) == (
        date(2026, 1, 12),
        date(2026, 5, 31),
    )


def test_journal_all_period_uses_whole_semester() -> None:
    semester_start = date(2026, 1, 12)
    semester_end = date(2026, 4, 20)

    assert resolve_journal_period_from_settings("all", semester_start, semester_end) == (
        semester_start,
        semester_end,
    )


def test_journal_second_period_without_settings_uses_display_window_to_semester_end() -> None:
    semester_start = date(2026, 1, 12)
    semester_end = date(2026, 4, 20)

    assert resolve_journal_period_from_settings("second", semester_start, semester_end) == (
        date(2026, 3, 2),
        semester_end,
    )


def test_journal_first_period_without_settings_uses_first_display_window() -> None:
    semester_start = date(2026, 1, 12)
    semester_end = date(2026, 4, 20)

    assert resolve_journal_period_from_settings("first", semester_start, semester_end) == (
        semester_start,
        date(2026, 3, 1),
    )


def test_journal_first_period_prefers_explicit_attestation_dates() -> None:
    explicit_start = date(2026, 4, 1)
    explicit_end = date(2026, 5, 15)
    settings = AttestationSettings(
        attestation_type=AttestationType.FIRST,
        period_start_date=explicit_start,
        period_end_date=explicit_end,
    )

    assert resolve_journal_period_from_settings(
        "first",
        date(2026, 1, 12),
        date(2026, 5, 31),
        settings,
    ) == (explicit_start, explicit_end)


def test_journal_second_period_uses_explicit_start_to_semester_end() -> None:
    explicit_start = date(2026, 3, 2)
    explicit_end = date(2026, 4, 19)
    semester_end = date(2026, 4, 20)
    settings = AttestationSettings(
        attestation_type=AttestationType.SECOND,
        period_start_date=explicit_start,
        period_end_date=explicit_end,
    )

    assert resolve_journal_period_from_settings(
        "second",
        date(2026, 1, 12),
        semester_end,
        settings,
    ) == (explicit_start, semester_end)


def test_journal_semester_end_extends_to_explicit_second_period_end() -> None:
    semester_end = date(2026, 4, 20)
    explicit_end = date(2026, 5, 15)
    settings = AttestationSettings(
        attestation_type=AttestationType.SECOND,
        period_end_date=explicit_end,
    )

    assert resolve_journal_semester_end_from_settings(semester_end, settings) == explicit_end


def test_journal_second_period_uses_explicit_end_after_calculated_semester_end() -> None:
    explicit_start = date(2026, 4, 1)
    explicit_end = date(2026, 5, 15)
    semester_end = date(2026, 4, 20)
    settings = AttestationSettings(
        attestation_type=AttestationType.SECOND,
        period_start_date=explicit_start,
        period_end_date=explicit_end,
    )

    assert resolve_journal_period_from_settings(
        "second",
        date(2026, 1, 12),
        semester_end,
        settings,
    ) == (explicit_start, explicit_end)


def test_second_attestation_scores_stay_cumulative_with_explicit_window() -> None:
    semester_start = date(2026, 1, 12)
    explicit_start = date(2026, 4, 1)
    explicit_end = date(2026, 5, 15)
    settings = AttestationSettings(
        attestation_type=AttestationType.SECOND,
        semester_start_date=semester_start,
        period_start_date=explicit_start,
        period_end_date=explicit_end,
    )

    assert settings.get_effective_period() == (semester_start, explicit_end)
