"""Tests for APP_MODE=local_teacher configuration and lazy Telegram bot init."""

from unittest.mock import patch

import pytest
from pydantic import ValidationError


def test_local_teacher_mode_allows_empty_bot_and_minio_creds():
    """local_teacher mode allows empty bot/MinIO creds and disables forced secure cookies."""
    from app.core.config import Settings

    s = Settings(
        APP_MODE="local_teacher",
        ENVIRONMENT="production",
        TELEGRAM_BOT_TOKEN="",
        TELEGRAM_WEBHOOK_SECRET="",
        MINIO_ROOT_USER="",
        MINIO_ROOT_PASSWORD="",
    )
    assert s.is_local_teacher_mode is True
    assert s.effective_cookie_secure is False


def test_full_mode_still_requires_bot_tokens():
    """full mode still requires TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET."""
    from app.core.config import Settings

    with pytest.raises(ValidationError):
        Settings(
            APP_MODE="full",
            TELEGRAM_BOT_TOKEN="",
            TELEGRAM_WEBHOOK_SECRET="",
        )


def test_get_bot_returns_none_in_local_mode():
    """Importing telegram_bot does not crash and get_bot() returns None in local_teacher mode."""
    from app.bots import telegram_bot

    with patch.object(telegram_bot.settings, "APP_MODE", "local_teacher"):
        telegram_bot._bot_instance = None
        assert telegram_bot.get_bot() is None
