from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from io import BytesIO
from typing import Any, Callable
from urllib.parse import quote

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from pydantic import BaseModel, Field
from sqlalchemy import Float, String, and_, case, cast, func, or_, select
from sqlalchemy.orm import Query as SqlQuery
from sqlalchemy.orm import Session, joinedload

from .catalog import DOCUMENT_SERVICES, RECORD_MODULES
from .database import get_db
from .device_monitoring import device_health_counts, pending_sql_condition, stale_sql_condition
from .models import (
    Account,
    AuditLog,
    Device,
    DeviceMonitoringState,
    DeviceType,
    DocumentTag,
    Floor,
    ManagedDocument,
    ModuleRecord,
    Policy,
    Space,
    SpaceType,
    SystemCategory,
    account_policy,
)
from .routes_cgi import (
    serialize_account,
    serialize_category,
    serialize_device,
    serialize_device_type,
    serialize_document,
    serialize_floor,
    serialize_policy,
    serialize_space,
    serialize_space_type,
    serialize_tag,
)
from .routes_records import serialize as serialize_record
from .routes_audit import audit_query_columns, serialize as serialize_audit
from .audit import record_audit
from .security import account_from_token, bearer_token, permissions_for, require_permission


router = APIRouter(prefix="/api/list-data", tags=["list-data"])

DOCUMENT_PAGE_KEYS = {
    "assetRegulations": "asset_regulation",
    "contractorRegulations": "contractor_regulation",
    "crmp": "crmp",
    "ltmp": "ltmp",
}
RECORD_PAGE_KEYS = {key: key for key in RECORD_MODULES}
RECORD_PAGE_KEYS["maintenanceRegulations"] = "maintenance_requests"
DEFAULT_RECORD_PERMISSION = "ModuleRecords:ListAll"
XLSX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
TAIPEI = timezone(timedelta(hours=8), name="Asia/Taipei")


class ExportColumn(BaseModel):
    key: str = Field(max_length=80)
    label: str = Field(max_length=255)


class ListExportPayload(BaseModel):
    filename: str = Field(default="export.xlsx", max_length=255)
    sheet_name: str = Field(default="Sheet1", max_length=31)
    q: str = Field(default="", max_length=200)
    sort_by: str = Field(default="", max_length=80)
    sort_dir: str = Field(default="", pattern="^(|asc|desc)$")
    sort_mode: str = Field(default="smart", max_length=32)
    filters: dict[str, str] = Field(default_factory=dict)
    columns: list[ExportColumn] = Field(min_length=1, max_length=80)


def serialize_account_for_list(account: Account) -> dict[str, Any]:
    payload = serialize_account(account)
    payload.pop("password", None)
    return payload


def current_account(db: Session, authorization: str | None):
    return account_from_token(db, bearer_token(authorization))


def parse_filters(raw: str) -> dict[str, str]:
    if not raw:
        return {}
    try:
        value = json.loads(raw)
    except json.JSONDecodeError as error:
        raise HTTPException(status_code=400, detail="Invalid filters JSON") from error
    if not isinstance(value, dict) or len(value) > 30:
        raise HTTPException(status_code=400, detail="Invalid filters")
    return {str(key): str(item).strip()[:200] for key, item in value.items() if str(item).strip()}


def text_filter(expression: Any, value: str):
    return cast(expression, String).ilike(f"%{value}%")


def with_filters(query: SqlQuery, columns: dict[str, Any], filters: dict[str, str]) -> SqlQuery:
    for key, value in filters.items():
        expression = columns.get(key)
        if expression is not None:
            query = query.filter(text_filter(expression, value))
    return query


def order_query(query: SqlQuery, expression: Any, direction: str, fallback: Any) -> SqlQuery:
    if expression is None:
        return query.order_by(fallback)
    ordered = expression.desc() if direction == "desc" else expression.asc()
    return query.order_by(ordered, fallback)


def standard_config(module_key: str) -> dict[str, Any] | None:
    audit_columns = audit_query_columns()
    role_name = (
        select(func.min(Policy.name))
        .select_from(Policy)
        .join(account_policy, account_policy.c.policy_id == Policy.id)
        .where(account_policy.c.account_id == Account.id)
        .correlate(Account)
        .scalar_subquery()
    )
    enabled_label = case(
        (Account.enable.is_(True), "true yes enabled 是 啟用 启用"),
        else_="false no disabled 否 停用",
    )
    rent_label = case(
        (Space.rent.is_(True), "true yes available 是 開放 开放"),
        else_="false no unavailable 否 不開放 不开放",
    )
    stale = stale_sql_condition()
    pending = pending_sql_condition()
    monitored_status = case(
        (pending, "pending 待首次回报 待首次回報 awaiting first report"),
        (stale, "offline stale 失联 失聯 disconnected"),
        (DeviceMonitoringState.status_code == "warning", "warning 异常警示 異常警示"),
        (DeviceMonitoringState.status_code == "fault", "fault 故障停机 故障停機"),
        (DeviceMonitoringState.status_code == "offline", "offline 中断连线 中斷連線"),
        (DeviceMonitoringState.status_code == "maintenance", "maintenance 维修中 維修中"),
        else_="normal 正常运转 正常運轉",
    )
    monitoring_label = case(
        (DeviceMonitoringState.monitoring_enabled.is_(True), "enabled true 已启用 已啟用"),
        else_="disabled false 未启用 未啟用",
    )
    source_label = case(
        (DeviceMonitoringState.status_source == "device_api", "device_api Device Monitoring API 设备监控 API 設備監控 API"),
        else_="manual 人工维护 人工維護",
    )
    configs = {
        "policies": {
            "model": Policy,
            "permission": "PolicyManage:ListAll",
            "serializer": serialize_policy,
            "columns": {"id": Policy.id, "name": Policy.name, "permissions": Policy.permissions_csv, "description": Policy.description},
            "default": Policy.id.asc(),
        },
        "auditLogs": {
            "model": AuditLog,
            "permission": ["AuditLogManage:ListAll", "PolicyManage:ListAll"],
            "serializer": serialize_audit,
            "columns": {"id": AuditLog.id, **audit_columns},
            "default": AuditLog.id.desc(),
        },
        "accounts": {
            "model": Account,
            "permission": "AccountManage:ListAll",
            "serializer": serialize_account_for_list,
            "columns": {"id": Account.id, "name": Account.name, "account": Account.account, "policies": role_name, "description": Account.description, "enable": enabled_label},
            "default": Account.id.asc(),
            "options": [joinedload(Account.policies)],
        },
        "floors": {
            "model": Floor,
            "permission": "FloorManage:ListAll",
            "serializer": serialize_floor,
            "columns": {"id": Floor.id, "name": Floor.name, "short_code": Floor.short_code, "description": Floor.description},
            "default": Floor.id.asc(),
        },
        "spaceTypes": {
            "model": SpaceType,
            "permission": "SpaceTypeManage:ListAll",
            "serializer": serialize_space_type,
            "columns": {"id": SpaceType.id, "name": SpaceType.name, "short_code": SpaceType.short_code},
            "default": SpaceType.id.asc(),
        },
        "spaces": {
            "model": Space,
            "permission": "SpaceManage:ListAll",
            "serializer": serialize_space,
            "columns": {"id": Space.id, "name": Space.name, "type": Space.type, "floor_id": Space.floor_id, "short_code": Space.short_code, "description": Space.description, "rent": rent_label, "rent_price_info": Space.rent_price_info, "space_code": Space.space_code},
            "default": Space.id.asc(),
        },
        "systemCategories": {
            "model": SystemCategory,
            "permission": "SystemCategoryManage:ListAll",
            "serializer": serialize_category,
            "columns": {"id": SystemCategory.id, "name": SystemCategory.name, "short_code": SystemCategory.short_code, "description": SystemCategory.description},
            "default": SystemCategory.id.asc(),
        },
        "deviceTypes": {
            "model": DeviceType,
            "permission": "DeviceTypeManage:ListAll",
            "serializer": serialize_device_type,
            "columns": {"id": DeviceType.id, "name": DeviceType.name, "short_code": DeviceType.short_code, "description": DeviceType.description},
            "default": DeviceType.id.asc(),
        },
        "devices": {
            "model": Device,
            "permission": "DeviceManage:ListAll",
            "serializer": serialize_device,
            "columns": {
                "id": Device.id,
                "floor_id": Device.floor_id,
                "space_id": Device.space_id,
                "device_name": Device.device_name,
                "serial_number": Device.serial_number,
                "short_code": Device.short_code,
                "device_code": Device.device_code,
                "status": Device.status,
                "monitoring_enabled": monitoring_label,
                "status_code": DeviceMonitoringState.status_code,
                "effective_status_code": monitored_status,
                "status_source": source_label,
                "status_message": func.coalesce(DeviceMonitoringState.alarm_code, "") + " " + func.coalesce(DeviceMonitoringState.message, ""),
                "alarm_code": DeviceMonitoringState.alarm_code,
                "last_seen_at": DeviceMonitoringState.last_seen_at,
            },
            "default": Device.id.asc(),
            "outerjoin": DeviceMonitoringState,
            "options": [joinedload(Device.monitoring_state)],
        },
    }
    return configs.get(module_key)


def standard_query(db: Session, module_key: str, account: Any, q: str, filters: dict[str, str], sort_by: str, sort_dir: str):
    config = standard_config(module_key)
    if not config:
        return None
    required_permissions = config["permission"] if isinstance(config["permission"], list) else [config["permission"]]
    if not any(permission in permissions_for(account) for permission in required_permissions):
        require_permission(account, required_permissions[0])
    query = db.query(config["model"])
    if config.get("outerjoin") is not None:
        query = query.outerjoin(config["outerjoin"])
    for option in config.get("options", []):
        query = query.options(option)
    all_total = query.count()
    columns = config["columns"]
    if q:
        query = query.filter(or_(*[text_filter(expression, q) for expression in columns.values()]))
    if module_key == "devices" and filters.get("health"):
        health = filters.pop("health")
        stale = stale_sql_condition()
        pending = pending_sql_condition()
        unmonitored = or_(DeviceMonitoringState.device_id.is_(None), DeviceMonitoringState.monitoring_enabled.is_(False))
        if health == "stale":
            query = query.filter(stale)
        elif health == "pending":
            query = query.filter(pending)
        elif health == "unmonitored":
            query = query.filter(unmonitored)
        elif health == "normal":
            query = query.filter(
                or_(
                    and_(unmonitored, Device.status.in_(["正常运转", "正常運轉"])),
                    and_(DeviceMonitoringState.monitoring_enabled.is_(True), ~stale, ~pending, DeviceMonitoringState.status_code == "normal"),
                )
            )
        elif health == "alert":
            query = query.filter(
                or_(
                    and_(unmonitored, ~Device.status.in_(["正常运转", "正常運轉"])),
                    stale,
                    pending,
                    and_(DeviceMonitoringState.monitoring_enabled.is_(True), DeviceMonitoringState.status_code != "normal"),
                )
            )
    query = with_filters(query, columns, filters)
    total = query.count()
    if sort_by in columns and sort_dir in {"asc", "desc"}:
        query = order_query(query, columns[sort_by], sort_dir, config["model"].id.asc())
    else:
        query = query.order_by(config["default"])
    return query, config["serializer"], total, all_total, {}


def document_query(db: Session, module_key: str, account: Any, q: str, filters: dict[str, str], sort_by: str, sort_dir: str):
    service_key = DOCUMENT_PAGE_KEYS.get(module_key)
    if not service_key:
        return None
    config = next(item for item in DOCUMENT_SERVICES.values() if item["key"] == service_key)
    require_permission(account, config["list_permission"])
    query = db.query(ManagedDocument).filter(ManagedDocument.service_key == service_key)
    all_total = query.count()
    tag_name = (
        select(DocumentTag.name)
        .where(DocumentTag.id == ManagedDocument.tag, DocumentTag.service_key == service_key)
        .correlate(ManagedDocument)
        .scalar_subquery()
    )
    columns = {
        "id": ManagedDocument.id,
        "title": ManagedDocument.title,
        "description": ManagedDocument.description,
        "tag": tag_name,
        "upload_time": ManagedDocument.upload_time,
        "user": ManagedDocument.user,
        "file_name": ManagedDocument.file_path,
    }
    if q:
        tag_ids = db.query(DocumentTag.id).filter(DocumentTag.service_key == service_key, DocumentTag.name.ilike(f"%{q}%"))
        query = query.filter(or_(*[text_filter(expression, q) for expression in columns.values()], ManagedDocument.tag.in_(tag_ids)))
    query = with_filters(query, columns, filters)
    total = query.count()
    if sort_by in columns and sort_dir in {"asc", "desc"}:
        query = order_query(query, columns[sort_by], sort_dir, ManagedDocument.id.desc())
    else:
        query = query.order_by(ManagedDocument.id.desc())
    tags = db.query(DocumentTag).filter(DocumentTag.service_key == service_key).order_by(DocumentTag.id).all()
    return query, serialize_document, total, all_total, {"tags": [serialize_tag(tag) for tag in tags]}


def record_permission(account: Any, module_key: str) -> None:
    config = RECORD_MODULES[module_key]
    permissions = set(permissions_for(account))
    custom = config.get("permissions", {}).get("list")
    if custom in permissions or DEFAULT_RECORD_PERMISSION in permissions:
        return
    require_permission(account, custom or DEFAULT_RECORD_PERMISSION)


def record_sort_expression(module_key: str, sort_by: str) -> Any:
    if sort_by == "id":
        return ModuleRecord.id
    if sort_by == "file_name":
        return ModuleRecord.file_path
    if sort_by in {"user", "created_at", "updated_at"}:
        return getattr(ModuleRecord, sort_by)
    fields = {field["name"]: field for field in RECORD_MODULES[module_key].get("fields", [])}
    field = fields.get(sort_by)
    if not field:
        return None
    expression = func.json_extract(ModuleRecord.data_json, f"$.{sort_by}")
    return cast(expression, Float) if field.get("type") == "number" else expression


def repair_smart_order(sort_mode: str) -> list[Any]:
    status = func.coalesce(func.json_extract(ModuleRecord.data_json, "$.status"), "new")
    urgency = func.coalesce(func.json_extract(ModuleRecord.data_json, "$.urgency"), "general")
    due = func.json_extract(ModuleRecord.data_json, "$.due_at")
    closed = case((status.in_(["completed", "verified", "closed", "canceled"]), 1), else_=0)
    urgency_rank = case((urgency == "immediate", 0), (urgency == "urgent", 1), else_=2)
    status_rank = case(
        (status == "new", 0), (status == "accepted", 1), (status == "assigned", 2),
        (status == "scheduled", 3), (status == "in_progress", 4), (status == "waiting_parts", 5),
        (status == "completed", 6), (status == "verified", 7), (status == "closed", 8), else_=9,
    )
    overdue = case((and_(closed == 0, due.is_not(None), due < func.datetime("now", "+8 hours")), 0), else_=1)
    if sort_mode == "due":
        return [closed.asc(), due.asc().nulls_last(), urgency_rank.asc(), ModuleRecord.created_at.desc()]
    if sort_mode == "urgency":
        return [closed.asc(), urgency_rank.asc(), overdue.asc(), due.asc().nulls_last(), ModuleRecord.created_at.desc()]
    if sort_mode == "newest":
        return [ModuleRecord.created_at.desc(), ModuleRecord.id.desc()]
    if sort_mode == "status":
        return [status_rank.asc(), urgency_rank.asc(), due.asc().nulls_last(), ModuleRecord.created_at.desc()]
    return [closed.asc(), overdue.asc(), urgency_rank.asc(), status_rank.asc(), due.asc().nulls_last(), ModuleRecord.created_at.desc(), ModuleRecord.id.desc()]


def record_query(db: Session, page_key: str, account: Any, q: str, filters: dict[str, str], sort_by: str, sort_dir: str, sort_mode: str):
    module_key = RECORD_PAGE_KEYS.get(page_key)
    if not module_key:
        return None
    record_permission(account, module_key)
    query = db.query(ModuleRecord).filter(ModuleRecord.module_key == module_key)
    all_total = query.count()
    if q:
        pattern = f"%{q}%"
        query = query.filter(or_(ModuleRecord.data_json.ilike(pattern), ModuleRecord.file_path.ilike(pattern), ModuleRecord.user.ilike(pattern), cast(ModuleRecord.id, String).ilike(pattern)))
    for key, value in filters.items():
        expression = record_sort_expression(module_key, key)
        if expression is not None:
            query = query.filter(text_filter(expression, value))
    total = query.count()
    expression = record_sort_expression(module_key, sort_by)
    if expression is not None and sort_dir in {"asc", "desc"}:
        query = order_query(query, expression, sort_dir, ModuleRecord.id.desc())
    elif module_key == "maintenance_requests":
        query = query.order_by(*repair_smart_order(sort_mode))
    else:
        query = query.order_by(ModuleRecord.id.desc())
    return query, serialize_record, total, all_total, {}


def build_list_query(db: Session, module_key: str, account: Any, q: str, filters: dict[str, str], sort_by: str, sort_dir: str, sort_mode: str):
    for builder in (standard_query, document_query):
        result = builder(db, module_key, account, q, filters, sort_by, sort_dir)
        if result:
            return result
    result = record_query(db, module_key, account, q, filters, sort_by, sort_dir, sort_mode)
    if result:
        return result
    raise HTTPException(status_code=404, detail="Unknown list module")


def repair_summary(db: Session, now: datetime | None = None) -> dict[str, int]:
    query = db.query(ModuleRecord).filter(ModuleRecord.module_key == "maintenance_requests")
    status = func.coalesce(func.json_extract(ModuleRecord.data_json, "$.status"), "new")
    urgency = func.coalesce(func.json_extract(ModuleRecord.data_json, "$.urgency"), "general")
    due = func.json_extract(ModuleRecord.data_json, "$.due_at")
    completion = func.coalesce(func.json_extract(ModuleRecord.data_json, "$.completion_time"), cast(ModuleRecord.updated_at, String))
    open_condition = ~status.in_(["completed", "verified", "closed", "canceled"])
    current = now or datetime.now(TAIPEI)
    if current.tzinfo is None:
        current = current.replace(tzinfo=TAIPEI)
    current = current.astimezone(TAIPEI)
    return {
        "open": query.filter(open_condition).count(),
        "urgent": query.filter(open_condition, urgency.in_(["urgent", "immediate"])).count(),
        "overdue": query.filter(open_condition, due.is_not(None), due < current.strftime("%Y-%m-%dT%H:%M")).count(),
        "doneMonth": query.filter(status.in_(["completed", "verified", "closed"]), completion.like(current.strftime("%Y-%m") + "%")).count(),
    }


def export_value(item: dict[str, Any], key: str, lookups: dict[str, Any]) -> Any:
    if key == "file_name":
        return str(item.get("file_path") or "").split("/")[-1]
    if key == "permissions":
        return ", ".join(item.get("permissions") or [])
    if key == "actor":
        name = item.get("actor_name") or item.get("actor_account") or ""
        account = item.get("actor_account") or ""
        return f"{name} ({account})" if account and account != name else name
    if key == "target":
        label = item.get("target_label") or ""
        target_id = item.get("target_id") or ""
        return f"{label} (#{target_id})" if label and target_id else label or (f"#{target_id}" if target_id else "")
    if key == "tag" and lookups.get("tags"):
        return next((tag["name"] for tag in lookups["tags"] if str(tag["id"]) == str(item.get("tag"))), "")
    if key in item:
        value = item[key]
    else:
        value = (item.get("data") or {}).get(key, "")
    if isinstance(value, list):
        return " | ".join(str(entry) for entry in value)
    if isinstance(value, (dict, tuple, set)):
        return json.dumps(value, ensure_ascii=False)
    return value if value is not None else ""


@router.post("/{module_key}/export")
def export_list_data(
    module_key: str,
    payload: ListExportPayload,
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    account = current_account(db, authorization)
    query, serializer, _total, _all_total, lookups = build_list_query(
        db,
        module_key,
        account,
        payload.q.strip(),
        {key: str(value).strip()[:200] for key, value in payload.filters.items() if str(value).strip()},
        payload.sort_by,
        payload.sort_dir,
        payload.sort_mode,
    )
    workbook = Workbook(write_only=True)
    invalid = set('[]:*?/\\')
    title = "".join("_" if char in invalid else char for char in payload.sheet_name).strip() or "Sheet1"
    sheet = workbook.create_sheet(title=title[:31])
    sheet.append([column.label for column in payload.columns])
    export_query = query if module_key == "accounts" else query.yield_per(500)
    for row in export_query:
        item = serializer(row)
        sheet.append([export_value(item, column.key, lookups) for column in payload.columns])
    output = BytesIO()
    workbook.save(output)
    output.seek(0)
    filename = payload.filename if payload.filename.lower().endswith(".xlsx") else f"{payload.filename}.xlsx"
    record_audit(db, account, action="export", module_key=module_key, target_type="workbook", target_label=filename, request=request)
    return StreamingResponse(
        output,
        media_type=XLSX_MEDIA_TYPE,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )


@router.get("/{module_key}")
def list_data(
    module_key: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    q: str = Query(default="", max_length=200),
    sort_by: str = Query(default="", max_length=80),
    sort_dir: str = Query(default="", pattern="^(|asc|desc)$"),
    filters: str = Query(default="", max_length=8000),
    sort_mode: str = Query(default="smart", max_length=32),
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = current_account(db, authorization)
    query, serializer, total, all_total, lookups = build_list_query(db, module_key, account, q.strip(), parse_filters(filters), sort_by, sort_dir, sort_mode)
    total_pages = max(1, (total + page_size - 1) // page_size)
    current_page = min(page, total_pages)
    rows = query.offset((current_page - 1) * page_size).limit(page_size).all()
    response = {
        "items": [serializer(row) for row in rows],
        "pagination": {"page": current_page, "page_size": page_size, "total": total, "all_total": all_total, "total_pages": total_pages},
        "lookups": lookups,
    }
    if module_key == "devices":
        response["summary"] = {"device_health": device_health_counts(db)}
    elif module_key == "maintenanceRegulations":
        response["summary"] = {"repair": repair_summary(db)}
    return response
