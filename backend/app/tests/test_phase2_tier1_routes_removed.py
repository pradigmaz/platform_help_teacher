"""Phase 2 Tier-1 dead routes removal regression tests."""

from app.api.v1.endpoints import public_reports
from app.api.v1.endpoints.groups import settings as group_settings


def _route_signatures(router) -> set[tuple[str, str]]:
    signatures: set[tuple[str, str]] = set()
    for route in router.routes:
        path = getattr(route, "path", None)
        methods = getattr(route, "methods", None) or set()
        if path is None:
            continue
        for method in methods:
            signatures.add((method, path))
    return signatures


def test_update_lab_settings_route_removed() -> None:
    assert not hasattr(group_settings, "update_lab_settings")
    assert ("PATCH", "/{group_id}/lab-settings") not in _route_signatures(group_settings.router)


def test_check_report_status_route_removed() -> None:
    assert not hasattr(public_reports, "check_report_status")
    assert ("GET", "/report/{code}/check") not in _route_signatures(public_reports.router)
