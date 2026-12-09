"""
API endpoints для управления предметами.
"""

import logging
from typing import cast
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import deps
from app.crud import crud_subject
from app.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter()


# === Schemas ===


class SubjectCreate(BaseModel):
    name: str
    code: str | None = None
    description: str | None = None


class SubjectResponse(BaseModel):
    id: UUID
    name: str
    code: str | None
    description: str | None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class TeacherSubjectResponse(BaseModel):
    id: UUID
    subject_id: UUID
    subject_name: str
    group_id: UUID | None
    group_name: str | None
    semester: str | None
    is_active: bool


class AssignTeacherRequest(BaseModel):
    teacher_id: UUID
    subject_id: UUID
    group_id: UUID | None = None
    semester: str | None = None


# === Endpoints ===


@router.get("/", response_model=list[SubjectResponse])
async def list_subjects(
    active_only: bool = Query(True),
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_teacher),
):
    """Получить список всех предметов"""
    subjects = await crud_subject.get_all_subjects(db, active_only)
    return subjects
