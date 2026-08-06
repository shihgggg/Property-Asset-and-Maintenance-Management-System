from __future__ import annotations

import json
from datetime import timezone
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Header, Query, Request
from sqlalchemy import String, case, cast, func, or_
from sqlalchemy.orm import Session

from .audit import record_audit
from .database import get_db
from .models import AuditLog
from .security import bearer_token, account_from_token, permissions_for, require_permission


router = APIRouter(prefix="/api/audit-logs", tags=["audit-logs"])

ACTION_SEARCH = {
    "login": "login sign in 登入系统 登入系統",
    "logout": "logout sign out 登出系统 登出系統",
    "login_failed": "login failed 登入失败 登入失敗",
    "create": "create created 新增资料 新增資料",
    "update": "update edited 编辑资料 編輯資料",
    "delete": "delete deleted 删除资料 刪除資料",
    "preview": "preview 在线预览 線上預覽",
    "download": "download 下载文件 下載文件",
    "export": "export excel 汇出 匯出",
    "import": "import excel 汇入 匯入",
    "import_validate": "validate import excel 验证汇入 驗證匯入",
    "rotate_api_key": "rotate api key 轮换金钥 輪換金鑰",
    "update_api_allowlist": "ip allowlist 白名单 白名單",
    "configure_monitoring": "configure device monitoring 调整设备监控 調整設備監控",
    "device_status_update": "device status changed 设备状态变化 設備狀態變化",
}

MODULE_SEARCH = {
    "authentication": "authentication login 登入与验证 登入與驗證",
    "excel": "excel import export 汇入汇出 匯入匯出",
    "device_integration": "api integration api 对接 api 對接",
    "devices": "devices managed devices 纳管设备 納管設備",
    "maintenance_requests": "repair requests 住户报修 住戶報修",
}


def audit_query_columns() -> dict[str, Any]:
    action = case(*[(AuditLog.action == key, value) for key, value in ACTION_SEARCH.items()], else_=AuditLog.action)
    module = case(*[(AuditLog.module_key == key, value) for key, value in MODULE_SEARCH.items()], else_=AuditLog.module_key)
    actor = func.coalesce(AuditLog.actor_name, "") + " " + func.coalesce(AuditLog.actor_account, "")
    target = func.coalesce(AuditLog.target_label, "") + " " + func.coalesce(AuditLog.target_id, "")
    return {
        "created_at": AuditLog.created_at,
        "actor": actor,
        "action": action,
        "module_key": module,
        "target": target,
        "ip_address": AuditLog.ip_address,
    }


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
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
    q: Annotated[str, Query(max_length=200)] = "",
    sort_by: Annotated[str, Query(max_length=80)] = "created_at",
    sort_dir: Annotated[str, Query(pattern="^(asc|desc)$")] = "desc",
    filters: Annotated[str, Query(max_length=8000)] = "",
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = account_from_token(db, bearer_token(authorization))
    permission_set = set(permissions_for(account))
    if "AuditLogManage:ListAll" not in permission_set:
        require_permission(account, "PolicyManage:ListAll")
    query = db.query(AuditLog)
    all_total = query.count()
    display_columns = audit_query_columns()
    searchable = [
        AuditLog.actor_account,
        AuditLog.actor_name,
        AuditLog.action,
        AuditLog.module_key,
        AuditLog.target_type,
        AuditLog.target_id,
        AuditLog.target_label,
        AuditLog.ip_address,
        AuditLog.created_at,
        *display_columns.values(),
    ]
    if q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(or_(*[cast(column, String).ilike(pattern) for column in searchable]))
    try:
        column_filters = json.loads(filters) if filters else {}
    except ValueError:
        column_filters = {}
    filter_columns = display_columns
    if isinstance(column_filters, dict):
        for key, value in list(column_filters.items())[:30]:
            if key in filter_columns and str(value).strip():
                query = query.filter(cast(filter_columns[key], String).ilike(f"%{str(value).strip()[:200]}%"))
    total = query.count()
    sort_columns = {**filter_columns, "id": AuditLog.id}
    sort_column = sort_columns.get(sort_by, AuditLog.created_at)
    query = query.order_by(sort_column.asc() if sort_dir == "asc" else sort_column.desc(), AuditLog.id.desc())
    total_pages = max(1, (total + page_size - 1) // page_size)
    current_page = min(page, total_pages)
    entries = query.offset((current_page - 1) * page_size).limit(page_size).all()
    return {
        "audit_logs": [serialize(entry) for entry in entries],
        "pagination": {"page": current_page, "page_size": page_size, "total": total, "all_total": all_total, "total_pages": total_pages},
    }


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
