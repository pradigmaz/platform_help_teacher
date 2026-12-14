from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import deps
from app.api.v1.api import create_api_router
from app.api.v1.endpoints import admin_reports
from app.core.config import settings
from app.db.session import get_db


def test_local_teacher_hides_impersonate_and_feedback(monkeypatch):
    monkeypatch.setattr(settings, "APP_MODE", "local_teacher")
    app = FastAPI()
    app.include_router(create_api_router(), prefix="/api/v1")

    with TestClient(app) as client:
        assert client.post("/api/v1/admin/impersonate/exit").status_code == 404
        assert client.get("/api/v1/feedback").status_code == 404


def test_admin_reports_group_and_student_routes_registered():
    paths = {route.path for route in admin_reports.router.routes}
    assert "/reports/group/{group_id}" in paths
    assert "/reports/group/{group_id}/student/{student_id}" in paths


def test_admin_reports_group_and_student_endpoints():
    group_id = uuid4()
    student_id = uuid4()
    teacher = SimpleNamespace(id=uuid4(), role=SimpleNamespace(value="teacher"))
    group = SimpleNamespace(id=group_id, code="231", name="Group 231")

    db = AsyncMock()
    execute_result = MagicMock()
    execute_result.scalar_one_or_none.return_value = group
    db.execute = AsyncMock(return_value=execute_result)

    app = FastAPI()
    app.include_router(admin_reports.router, prefix="/api/v1/admin")
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[deps.get_current_teacher] = lambda: teacher

    group_payload = {
        "group_code": "231",
        "group_name": "Group 231",
        "report_type": "full",
        "show_names": True,
        "show_grades": True,
        "show_attendance": True,
        "show_rating": True,
        "total_students": 0,
        "students": [],
    }
    student_payload = {
        "id": str(student_id),
        "name": "Student One",
        "group_code": "231",
        "labs_completed": 0,
        "labs_total": 0,
    }

    collector_instance = MagicMock()
    collector_instance.get_group_report_data = AsyncMock(return_value=group_payload)
    collector_instance.get_student_report_data = AsyncMock(return_value=student_payload)

    with (
        patch.object(admin_reports, "ReportDataCollector", return_value=collector_instance, create=True),
        TestClient(app) as client,
    ):
        resp_group = client.get(f"/api/v1/admin/reports/group/{group_id}")
        assert resp_group.status_code == 200
        assert resp_group.json()["group_code"] == "231"

        resp_student = client.get(f"/api/v1/admin/reports/group/{group_id}/student/{student_id}")
        assert resp_student.status_code == 200
        assert resp_student.json()["id"] == str(student_id)

        execute_result.scalar_one_or_none.return_value = None
        assert client.get(f"/api/v1/admin/reports/group/{group_id}").status_code == 404
        assert client.get(f"/api/v1/admin/reports/group/{group_id}/student/{student_id}").status_code == 404
