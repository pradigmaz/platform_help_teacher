"""Tests for APP_MODE=local_teacher routing, auth, and HTTP cookie behavior."""

from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.deps import get_db
from app.core.config import settings


def test_student_and_webhook_routes_disabled_in_local_mode():
    """Student, webhook, and public_reports routers are excluded in local_teacher mode."""
    from app.api.v1.api import create_api_router

    with patch.object(settings, "APP_MODE", "local_teacher"):
        router = create_api_router()

    app = FastAPI()
    app.include_router(router, prefix=settings.API_V1_STR)
    client = TestClient(app)

    assert client.get("/api/v1/student/profile").status_code == 404
    assert client.post("/api/v1/webhooks/telegram").status_code == 404


def test_auth_mode_endpoint_returns_app_mode():
    """GET /api/v1/auth/mode returns current app_mode and local_login_enabled."""
    from app.api.v1.api import create_api_router

    with patch.object(settings, "APP_MODE", "local_teacher"):
        router = create_api_router()
        app = FastAPI()
        app.include_router(router, prefix=settings.API_V1_STR)
        client = TestClient(app)

        resp = client.get("/api/v1/auth/mode")
        assert resp.status_code == 200
        assert resp.json() == {"app_mode": "local_teacher", "local_login_enabled": True}


def test_otp_blocked_before_csrf_in_local_mode():
    """POST /api/v1/auth/otp returns 404 before CSRF validation in local_teacher mode."""
    from app.api.v1.api import create_api_router

    with patch.object(settings, "APP_MODE", "local_teacher"):
        router = create_api_router()
        app = FastAPI()
        app.include_router(router, prefix=settings.API_V1_STR)
        client = TestClient(app)

        resp = client.post("/api/v1/auth/otp", json={"otp": "123456"})
        assert resp.status_code == 404


def test_dev_login_works_in_local_mode_with_production_env_and_http_cookies():
    """POST /api/v1/auth/dev-login works in local_teacher + production without Secure cookies."""
    from app.api.v1.api import create_api_router
    from app.models.user import UserRole

    mock_user = MagicMock()
    mock_user.id = 1
    mock_user.role = UserRole.ADMIN
    mock_user.is_active = True
    mock_user.username = "teacher"
    mock_user.full_name = "Teacher"

    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = mock_user

    mock_db = AsyncMock()
    mock_db.execute.return_value = mock_result

    async def override_get_db():
        yield mock_db

    with (
        patch.object(settings, "APP_MODE", "local_teacher"),
        patch.object(settings, "ENVIRONMENT", "production"),
        patch.object(settings, "COOKIE_SECURE", None),
        patch(
            "app.api.v1.endpoints.auth.session_service.create_session",
            new_callable=AsyncMock,
            return_value="test-session",
        ),
        patch("app.api.v1.endpoints.auth.security.create_access_token", return_value="test-jwt"),
        patch("fastapi_csrf_protect.CsrfProtect.validate_csrf", new_callable=AsyncMock),
    ):
        router = create_api_router()
        app = FastAPI()
        app.include_router(router, prefix=settings.API_V1_STR)
        app.dependency_overrides[get_db] = override_get_db
        client = TestClient(app)

        resp = client.post("/api/v1/auth/dev-login")
        assert resp.status_code == 200
        set_cookie_headers = resp.headers.get_list("set-cookie")
        assert set_cookie_headers
        for header in set_cookie_headers:
            assert "; Secure" not in header and "; secure" not in header.lower()
