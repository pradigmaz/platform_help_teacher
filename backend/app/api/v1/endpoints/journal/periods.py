"""Date-range helpers for the admin journal view."""

from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.attestation_settings import AttestationSettings, AttestationType


def resolve_journal_semester_end_from_settings(
    semester_end: date,
    second_settings: AttestationSettings | None = None,
) -> date:
    if second_settings and second_settings.period_end_date and second_settings.period_end_date > semester_end:
        return second_settings.period_end_date
    return semester_end


def resolve_journal_period_from_settings(
    attestation_period: str,
    semester_start: date,
    semester_end: date,
    settings: AttestationSettings | None = None,
) -> tuple[date, date]:
    if attestation_period == "all":
        return semester_start, semester_end

    period_type = AttestationType(attestation_period)
    if settings and settings.period_start_date and settings.period_end_date:
        if period_type == AttestationType.SECOND:
            return settings.period_start_date, resolve_journal_semester_end_from_settings(semester_end, settings)
        return settings.period_start_date, settings.period_end_date

    if period_type == AttestationType.FIRST:
        return semester_start, semester_start + timedelta(weeks=7, days=-1)

    return semester_start + timedelta(weeks=7), semester_end


async def resolve_journal_period(
    db: AsyncSession,
    attestation_period: str,
    semester_start: date,
    semester_end: date,
) -> tuple[date, date]:
    settings: AttestationSettings | None = None
    if attestation_period != "all":
        period_type = AttestationType(attestation_period)
        result = await db.execute(
            select(AttestationSettings).where(AttestationSettings.attestation_type == period_type)
        )
        settings = result.scalar_one_or_none()

    return resolve_journal_period_from_settings(
        attestation_period,
        semester_start,
        semester_end,
        settings,
    )


async def resolve_journal_semester_end(db: AsyncSession, semester_end: date) -> date:
    result = await db.execute(
        select(AttestationSettings).where(AttestationSettings.attestation_type == AttestationType.SECOND)
    )
    return resolve_journal_semester_end_from_settings(semester_end, result.scalar_one_or_none())
