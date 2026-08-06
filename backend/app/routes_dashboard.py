from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, Header
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session, joinedload

from .catalog import DOCUMENT_SERVICES, RECORD_MODULES
from .database import get_db
from .device_monitoring import device_health_counts, monitoring_payload, pending_sql_condition, stale_sql_condition
from .models import Device, DeviceMonitoringState, DeviceStatusEvent, ManagedDocument, ModuleRecord
from .security import bearer_token, account_from_token, permissions_for


router = APIRouter(prefix="/api", tags=["dashboard"])

TAIPEI = timezone(timedelta(hours=8), name="Asia/Taipei")
CLOSED_REPAIR_STATUSES = {"completed", "verified", "closed", "canceled"}
RECORD_DEFAULT_PERMISSIONS = {
    "list": "ModuleRecords:ListAll",
    "create": "ModuleRecords:Create",
}
DOCUMENT_ROUTES = {
    "asset_regulation": "assetRegulations",
    "contractor_regulation": "contractorRegulations",
    "crmp": "crmp",
    "ltmp": "ltmp",
}
RECORD_ROUTES = {
    "maintenance_requests": "maintenanceRegulations",
    "personnel_licenses": "personnel_licenses",
    "equipment_rentals": "equipment_rentals",
    "space_rentals": "space_rentals",
    "performance_evaluations": "performance_evaluations",
    "work_records": "work_records",
}


def _json_data(record: ModuleRecord) -> dict[str, Any]:
    try:
        value = json.loads(record.data_json or "{}")
    except (TypeError, ValueError):
        return {}
    return value if isinstance(value, dict) else {}


def _record_allowed(permission_set: set[str], module_key: str, action: str) -> bool:
    config = RECORD_MODULES[module_key]
    candidates = [config.get("permissions", {}).get(action), RECORD_DEFAULT_PERMISSIONS[action]]
    return any(permission and permission in permission_set for permission in candidates)


def _as_taipei(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(TAIPEI)


def _iso(value: datetime | None) -> str | None:
    converted = _as_taipei(value)
    return converted.isoformat() if converted else None


def _parse_local_datetime(value: Any) -> datetime | None:
    text = str(value or "").strip()
    if not text:
        return None
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=TAIPEI)
    return parsed.astimezone(TAIPEI)


def _repair_no(record: ModuleRecord, data: dict[str, Any]) -> str:
    if data.get("request_no"):
        return str(data["request_no"])
    date_text = str(data.get("request_date") or record.created_at.date()).replace("-", "")[:8]
    return f"MR-{date_text}-{record.id:04d}"


def _file_name(file_path: str) -> str:
    return Path(file_path or "").name


def _add_attention(
    items: list[dict[str, Any]],
    *,
    kind: str,
    severity: str,
    title: str,
    detail: str,
    date: datetime | None,
    route: str,
    record_id: int,
) -> None:
    items.append(
        {
            "kind": kind,
            "severity": severity,
            "title": title,
            "detail": detail,
            "date": date.isoformat() if date else None,
            "route": route,
            "record_id": record_id,
        }
    )


def build_dashboard(db: Session, account: Any, now: datetime | None = None) -> dict[str, Any]:
    current = now or datetime.now(TAIPEI)
    if current.tzinfo is None:
        current = current.replace(tzinfo=TAIPEI)
    current = current.astimezone(TAIPEI)
    permission_set = set(permissions_for(account))

    repair_view = _record_allowed(permission_set, "maintenance_requests", "list")
    record_view = "ModuleRecords:ListAll" in permission_set
    device_view = "DeviceManage:ListAll" in permission_set
    allowed_documents = [
        config
        for config in DOCUMENT_SERVICES.values()
        if config["list_permission"] in permission_set and config["key"] in DOCUMENT_ROUTES
    ]
    allowed_document_keys = [config["key"] for config in allowed_documents]

    available_sections: dict[str, dict[str, Any]] = {}
    if repair_view:
        available_sections["repairs"] = {
            "route": "maintenanceRegulations",
            "create": _record_allowed(permission_set, "maintenance_requests", "create"),
        }
    if device_view:
        available_sections["devices"] = {
            "route": "devices",
            "create": "DeviceManage:AddDevice" in permission_set,
        }
    if allowed_documents:
        route_config = allowed_documents[0]
        available_sections["documents"] = {
            "route": DOCUMENT_ROUTES[route_config["key"]],
            "create": any(config["add_permission"] in permission_set for config in allowed_documents),
        }
    asset_config = next((config for config in allowed_documents if config["key"] == "asset_regulation"), None)
    if asset_config:
        available_sections["asset_documents"] = {
            "route": "assetRegulations",
            "create": asset_config["add_permission"] in permission_set,
        }
    if record_view:
        for section, module_key in [
            ("licenses", "personnel_licenses"),
            ("equipment_rentals", "equipment_rentals"),
            ("space_rentals", "space_rentals"),
            ("performance", "performance_evaluations"),
            ("work_records", "work_records"),
        ]:
            available_sections[section] = {
                "route": RECORD_ROUTES[module_key],
                "create": _record_allowed(permission_set, module_key, "create"),
            }

    repairs: list[ModuleRecord] = []
    pending_repairs = 0
    repair_status = {"new": 0, "assigned": 0, "in_progress": 0, "waiting_parts": 0, "completed": 0}
    attention_items: list[dict[str, Any]] = []
    overdue_items = 0
    attention_total = 0

    if repair_view:
        repair_query = db.query(ModuleRecord).filter(ModuleRecord.module_key == "maintenance_requests")
        status_expr = func.coalesce(func.json_extract(ModuleRecord.data_json, "$.status"), "new")
        urgency_expr = func.coalesce(func.json_extract(ModuleRecord.data_json, "$.urgency"), "general")
        due_expr = func.json_extract(ModuleRecord.data_json, "$.due_at")
        open_condition = ~status_expr.in_(CLOSED_REPAIR_STATUSES)
        current_text = current.strftime("%Y-%m-%dT%H:%M")
        pending_repairs = repair_query.filter(open_condition).count()
        grouped_statuses = repair_query.with_entities(status_expr, func.count(ModuleRecord.id)).group_by(status_expr).all()
        for status, count in grouped_statuses:
            if status in {"new", "accepted"}:
                repair_status["new"] += count
            elif status in {"assigned", "scheduled"}:
                repair_status["assigned"] += count
            elif status == "in_progress":
                repair_status["in_progress"] += count
            elif status == "waiting_parts":
                repair_status["waiting_parts"] += count
            elif status in {"completed", "verified", "closed"}:
                repair_status["completed"] += count
        overdue_condition = and_(open_condition, due_expr.is_not(None), due_expr < current_text)
        urgent_condition = and_(open_condition, urgency_expr.in_(["immediate", "urgent"]), or_(due_expr.is_(None), due_expr >= current_text))
        overdue_count = repair_query.filter(overdue_condition).count()
        urgent_count = repair_query.filter(urgent_condition).count()
        overdue_items += overdue_count
        attention_total += overdue_count + urgent_count
        focus_repairs = repair_query.filter(or_(overdue_condition, urgent_condition)).order_by(due_expr.asc(), ModuleRecord.id.desc()).limit(16).all()
        for record in focus_repairs:
            data = _json_data(record)
            due_at = _parse_local_datetime(data.get("due_at"))
            urgency = str(data.get("urgency") or "general")
            title = _repair_no(record, data)
            detail = str(data.get("fault_location") or data.get("address") or data.get("resident_name") or "")
            if due_at and due_at < current:
                _add_attention(
                    attention_items,
                    kind="repair_overdue",
                    severity="critical",
                    title=title,
                    detail=detail,
                    date=due_at,
                    route="maintenanceRegulations",
                    record_id=record.id,
                )
            elif urgency in {"immediate", "urgent"}:
                _add_attention(
                    attention_items,
                    kind="repair_urgent",
                    severity="critical" if urgency == "immediate" else "warning",
                    title=title,
                    detail=detail,
                    date=due_at or _as_taipei(record.created_at),
                    route="maintenanceRegulations",
                    record_id=record.id,
                )
        repairs = repair_query.order_by(ModuleRecord.updated_at.desc(), ModuleRecord.id.desc()).limit(12).all()

    if record_view:
        license_query = db.query(ModuleRecord).filter(ModuleRecord.module_key == "personnel_licenses")
        license_limit = current + timedelta(days=30)
        valid_until_expr = func.json_extract(ModuleRecord.data_json, "$.valid_until")
        license_condition = and_(valid_until_expr.is_not(None), valid_until_expr <= license_limit.strftime("%Y-%m-%d"))
        expired_condition = and_(valid_until_expr.is_not(None), valid_until_expr < current.strftime("%Y-%m-%d"))
        license_total = license_query.filter(license_condition).count()
        expired_total = license_query.filter(expired_condition).count()
        attention_total += license_total
        overdue_items += expired_total
        license_records = license_query.filter(license_condition).order_by(valid_until_expr.asc(), ModuleRecord.id.desc()).limit(16).all()
        for record in license_records:
            data = _json_data(record)
            valid_until = _parse_local_datetime(data.get("valid_until"))
            if not valid_until or valid_until > license_limit:
                continue
            expired = valid_until < current
            _add_attention(
                attention_items,
                kind="license_expired" if expired else "license_expiring",
                severity="critical" if expired else "warning",
                title=str(data.get("certificate_name") or data.get("tag") or f"#{record.id}"),
                detail=str(data.get("holder_name") or ""),
                date=valid_until,
                route="personnel_licenses",
                record_id=record.id,
            )

        for module_key, route, kind in [
            ("equipment_rentals", "equipment_rentals", "equipment_rental_overdue"),
            ("space_rentals", "space_rentals", "space_rental_overdue"),
        ]:
            rental_query = db.query(ModuleRecord).filter(ModuleRecord.module_key == module_key)
            due_expr = func.json_extract(ModuleRecord.data_json, "$.due_time")
            return_expr = func.coalesce(func.json_extract(ModuleRecord.data_json, "$.return_time"), "")
            rental_condition = and_(due_expr.is_not(None), due_expr < current.strftime("%Y-%m-%dT%H:%M"), return_expr == "")
            rental_total = rental_query.filter(rental_condition).count()
            overdue_items += rental_total
            attention_total += rental_total
            rental_records = rental_query.filter(rental_condition).order_by(due_expr.asc(), ModuleRecord.id.desc()).limit(16).all()
            for record in rental_records:
                data = _json_data(record)
                due_time = _parse_local_datetime(data.get("due_time"))
                if not due_time or due_time >= current or str(data.get("return_time") or "").strip():
                    continue
                title = str(data.get("device_name") or data.get("space_name") or f"#{record.id}")
                _add_attention(
                    attention_items,
                    kind=kind,
                    severity="critical",
                    title=title,
                    detail=str(data.get("applicant") or ""),
                    date=due_time,
                    route=route,
                    record_id=record.id,
                )

    abnormal_devices = None
    device_health = None
    if device_view:
        monitoring_now = current.astimezone(timezone.utc).replace(tzinfo=None)
        device_health = device_health_counts(db, monitoring_now)
        stale_condition = stale_sql_condition(monitoring_now)
        pending_condition = pending_sql_condition()
        monitored_alert = and_(
            DeviceMonitoringState.monitoring_enabled.is_(True),
            or_(stale_condition, pending_condition, DeviceMonitoringState.status_code != "normal"),
        )
        manual_alert = and_(
            or_(DeviceMonitoringState.device_id.is_(None), DeviceMonitoringState.monitoring_enabled.is_(False)),
            ~Device.status.in_(["正常运转", "正常運轉"]),
        )
        device_alert_query = db.query(Device).outerjoin(DeviceMonitoringState).filter(or_(monitored_alert, manual_alert))
        abnormal_devices = device_alert_query.count()
        attention_total += abnormal_devices
        for device in device_alert_query.options(joinedload(Device.monitoring_state)).order_by(Device.id).limit(12).all():
            monitoring = monitoring_payload(device)
            stale = monitoring["stale"] or monitoring["pending_first_report"]
            _add_attention(
                attention_items,
                kind="device_stale" if stale else "device_alert",
                severity="critical" if stale or monitoring["effective_status_code"] in {"fault", "offline"} else "warning",
                title=device.device_name,
                detail=device.serial_number,
                date=_parse_local_datetime(monitoring["last_seen_at"]),
                route="devices",
                record_id=device.id,
            )
            attention_items[-1]["status_code"] = monitoring["effective_status_code"]
            attention_items[-1]["device_health_kind"] = (
                "pending" if monitoring["pending_first_report"] else "stale" if monitoring["stale"] else "status"
            )

    new_documents_this_month = None
    if allowed_document_keys:
        month_start = current.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        new_documents_this_month = (
            db.query(ManagedDocument)
            .filter(
                ManagedDocument.service_key.in_(allowed_document_keys),
                ManagedDocument.upload_time >= int(month_start.timestamp()),
            )
            .count()
        )

    activity: list[dict[str, Any]] = []
    if allowed_document_keys:
        documents = (
            db.query(ManagedDocument)
            .filter(ManagedDocument.service_key.in_(allowed_document_keys))
            .order_by(ManagedDocument.upload_time.desc())
            .limit(12)
            .all()
        )
        for document in documents:
            activity.append(
                {
                    "kind": "document",
                    "title": document.title or _file_name(document.file_path),
                    "user": document.user or "",
                    "occurred_at": datetime.fromtimestamp(document.upload_time, TAIPEI).isoformat(),
                    "route": DOCUMENT_ROUTES.get(document.service_key),
                    "record_id": document.id,
                }
            )

    if repair_view:
        for record in repairs:
            data = _json_data(record)
            activity.append(
                {
                    "kind": "repair",
                    "title": _repair_no(record, data),
                    "user": record.user or str(data.get("accepted_by") or data.get("assignee") or ""),
                    "occurred_at": _iso(record.updated_at or record.created_at),
                    "route": "maintenanceRegulations",
                    "record_id": record.id,
                }
            )

    if record_view:
        for module_key, kind, title_fields in [
            ("performance_evaluations", "performance", ["title", "tag"]),
            ("work_records", "work_record", ["subject", "content"]),
        ]:
            records = db.query(ModuleRecord).filter(ModuleRecord.module_key == module_key).order_by(ModuleRecord.updated_at.desc(), ModuleRecord.id.desc()).limit(8).all()
            for record in records:
                data = _json_data(record)
                title = next((str(data.get(field)) for field in title_fields if data.get(field)), f"#{record.id}")
                activity.append(
                    {
                        "kind": kind,
                        "title": title,
                        "user": record.user or str(data.get("publisher") or data.get("recorder") or ""),
                        "occurred_at": _iso(record.updated_at or record.created_at),
                        "route": RECORD_ROUTES[module_key],
                        "record_id": record.id,
                    }
                )

    if device_view:
        events = db.query(DeviceStatusEvent).order_by(DeviceStatusEvent.received_at.desc(), DeviceStatusEvent.id.desc()).limit(12).all()
        device_ids = {event.device_id for event in events}
        device_names = {item.id: item.device_name for item in db.query(Device).filter(Device.id.in_(device_ids)).all()} if device_ids else {}
        for event in events:
            activity.append(
                {
                    "kind": "device_status",
                    "title": device_names.get(event.device_id, f"#{event.device_id}"),
                    "user": "Device Monitoring API" if event.source == "device_api" else event.source,
                    "occurred_at": _iso(event.received_at),
                    "route": "devices",
                    "record_id": event.device_id,
                }
            )

    severity_rank = {"critical": 0, "warning": 1, "normal": 2}
    attention_items.sort(
        key=lambda item: (
            severity_rank.get(item["severity"], 3),
            item["date"] or "9999-12-31T23:59:59+08:00",
            item["record_id"],
        )
    )
    activity.sort(key=lambda item: item["occurred_at"] or "", reverse=True)

    return {
        "generated_at": current.isoformat(),
        "summary": {
            "pending_repairs": pending_repairs if repair_view else None,
            "overdue_items": overdue_items if any(key in available_sections for key in ["repairs", "licenses", "equipment_rentals", "space_rentals"]) else None,
            "abnormal_devices": abnormal_devices,
            "new_documents_this_month": new_documents_this_month,
            "attention_total": attention_total,
            "device_health": device_health,
        },
        "repair_status": repair_status if repair_view else None,
        "attention_items": attention_items[:8],
        "recent_activity": activity[:8],
        "available_sections": available_sections,
    }


@router.get("/dashboard")
def dashboard(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = account_from_token(db, bearer_token(authorization))
    return build_dashboard(db, account)
