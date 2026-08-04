from __future__ import annotations

from datetime import timezone
from typing import Any

from fastapi import APIRouter, Depends, Header, Request
from sqlalchemy.orm import Session

from .audit import record_audit
from .database import get_db
from .models import AuditLog
from .security import bearer_token, account_from_token, permissions_for, require_permission


router = APIRouter(prefix="/api/audit-logs", tags=["audit-logs"])


def serialize(entry: AuditLog) -> dict[str, Any]:
    created_at = entry.created_at
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    return {
        "id": entry.id,
        "actor_account": entry.actor_account,
        "actor_name": entry.actor_name,
        "action": entry.action,
        "module_key": entry.module_key,
        "target_type": entry.target_type,
        "target_id": entry.target_id,
        "target_label": entry.target_label,
        "ip_address": entry.ip_address,
        "created_at": created_at.isoformat(),
    }


@router.get("")
def list_audit_logs(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = account_from_token(db, bearer_token(authorization))
    permission_set = set(permissions_for(account))
    if "AuditLogManage:ListAll" not in permission_set:
        require_permission(account, "PolicyManage:ListAll")
    entries = db.query(AuditLog).order_by(AuditLog.id.desc()).all()
    return {"audit_logs": [serialize(entry) for entry in entries]}


@router.post("/logout")
def log_logout(
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    account = account_from_token(db, bearer_token(authorization))
    record_audit(
        db,
        account,
        action="logout",
        module_key="authentication",
        target_type="account",
        target_id=account.id,
        target_label=account.name,
        request=request,
    )
    return {"ok": True}
