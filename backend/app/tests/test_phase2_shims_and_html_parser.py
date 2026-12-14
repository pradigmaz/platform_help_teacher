"""Contract tests for Phase 2 shim removal and html_parser lxml migration."""

from pathlib import Path


def test_phase2_shim_modules_removed() -> None:
    services_dir = Path(__file__).resolve().parents[1] / "services"
    for shim_name in ("telegram_service.py", "bot_service.py", "attestation_service.py"):
        assert not (services_dir / shim_name).exists(), f"{shim_name} should be removed"


def test_html_parser_uses_lxml_not_html_parser() -> None:
    html_parser_path = Path(__file__).resolve().parents[1] / "services" / "html_parser.py"
    source = html_parser_path.read_text(encoding="utf-8")
    assert '"html.parser"' not in source
    assert "'html.parser'" not in source

    from app.services.html_parser import ParseResult, ScheduleHtmlParser

    result = ScheduleHtmlParser().parse_with_metadata("<div></div>")
    assert isinstance(result, ParseResult)


def test_direct_service_and_bot_imports() -> None:
    import app.bots.telegram_bot  # noqa: F401
    import app.bots.vk_bot  # noqa: F401
    from app.services import AttestationService  # noqa: F401
    from app.services import bot as bot_service  # noqa: F401
