from __future__ import annotations

from typing import Any

from fastapi import Request
from sqlalchemy.orm import Session

from .models import Account, AuditLog


SERVICE_MODULE_KEYS = {
    "PolicyManageService": "policies",
    "AccountManageService": "accounts",
    "FloorManageService": "floors",
    "SpaceTypeManageService": "spaceTypes",
    "SpaceManageService": "spaces",
    "SystemCategoryManageService": "systemCategories",
    "DeviceTypeManageService": "deviceTypes",
    "DeviceManageService": "devices",
}


def request_ip(request: Request | None) -> str:
    if request is None:
        return ""
    forwarded = request.headers.get("x-forwarded-for", "").split(",", 1)[0].strip()
    if forwarded:
        return forwarded[:64]
    return (request.client.host if request.client else "")[:64]


def record_audit(
    db: Session,
    account: Account | None,
    *,
    action: str,
    module_key: str,
    target_type: str = "",
    target_id: Any = "",
    target_label: Any = "",
    request: Request | None = None,
    actor_account: str = "",
    actor_name: str = "",
) -> None:
    entry = AuditLog(
        actor_account=(account.account if account else actor_account)[:255],
        actor_name=(account.name if account else actor_name)[:255],
        action=str(action or "")[:64],
        module_key=str(module_key or "")[:80],
        target_type=str(target_type or "")[:80],
        target_id=str(target_id or "")[:80],
        target_label=str(target_label or "")[:255],
        ip_address=request_ip(request),
    )
    try:
        db.add(entry)
        db.commit()
    except Exception:
        db.rollback()
