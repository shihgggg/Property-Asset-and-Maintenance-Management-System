from __future__ import annotations

import hashlib
import ipaddress
import secrets
from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException, Request
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from .audit import request_ip
from .models import Device, DeviceMonitoringState, IntegrationCredential


STATUS_LABELS = {
    "normal": "正常运转",
    "warning": "异常警示",
    "fault": "故障停机",
    "offline": "中断连线",
    "maintenance": "维修中",
}
LEGACY_STATUS_CODES = {
    "正常运转": "normal",
    "正常運轉": "normal",
    "异常警示": "warning",
    "異常警示": "warning",
    "故障停机": "fault",
    "故障停機": "fault",
    "过载跳脱": "fault",
    "過載跳脫": "fault",
    "中断连线": "offline",
    "中斷連線": "offline",
    "维修中": "maintenance",
    "維修中": "maintenance",
}


def utcnow() -> datetime:
    return datetime.utcnow()


def status_code(value: Any) -> str:
    raw = str(value or "").strip()
    if raw in STATUS_LABELS:
        return raw
    return LEGACY_STATUS_CODES.get(raw, "normal")


def status_label(code: str) -> str:
    return STATUS_LABELS.get(code, STATUS_LABELS["normal"])


def default_alarm_code(value: Any) -> str:
    return "overload_trip" if str(value or "").strip() in {"过载跳脱", "過載跳脫"} else ""


def monitoring_state_for(db: Session, device: Device, create: bool = False) -> DeviceMonitoringState | None:
    state = device.monitoring_state
    if state or not create:
        return state
    state = DeviceMonitoringState(
        device_id=device.id,
        monitoring_enabled=False,
        heartbeat_timeout_minutes=15,
        status_code=status_code(device.status),
        alarm_code=default_alarm_code(device.status),
        status_source="manual",
    )
    db.add(state)
    device.monitoring_state = state
    return state


def is_stale(state: DeviceMonitoringState | None, now: datetime | None = None) -> bool:
    if not state or not state.monitoring_enabled or not state.last_seen_at:
        return False
    current = now or utcnow()
    elapsed = (current - state.last_seen_at).total_seconds()
    return elapsed > max(5, state.heartbeat_timeout_minutes) * 60


def stale_sql_condition(now: datetime | None = None):
    current = (now or utcnow()).strftime("%Y-%m-%d %H:%M:%S")
    deadline = func.datetime(
        DeviceMonitoringState.last_seen_at,
        func.printf("+%d minutes", DeviceMonitoringState.heartbeat_timeout_minutes),
    )
    return and_(
        DeviceMonitoringState.monitoring_enabled.is_(True),
        DeviceMonitoringState.last_seen_at.is_not(None),
        deadline < current,
    )


def pending_sql_condition():
    return and_(DeviceMonitoringState.monitoring_enabled.is_(True), DeviceMonitoringState.last_seen_at.is_(None))


def device_health_counts(db: Session, now: datetime | None = None) -> dict[str, int]:
    summary = {
        "total": db.query(Device).count(),
        "normal": 0,
        "warning": 0,
        "fault": 0,
        "offline": 0,
        "maintenance": 0,
        "stale": 0,
        "pending": 0,
        "unmonitored": 0,
    }
    stale_condition = stale_sql_condition(now)
    summary["stale"] = db.query(DeviceMonitoringState).filter(stale_condition).count()
    summary["pending"] = db.query(DeviceMonitoringState).filter(pending_sql_condition()).count()
    active_condition = and_(
        DeviceMonitoringState.monitoring_enabled.is_(True),
        DeviceMonitoringState.last_seen_at.is_not(None),
        ~stale_condition,
    )
    for code in STATUS_LABELS:
        summary[code] = db.query(DeviceMonitoringState).filter(active_condition, DeviceMonitoringState.status_code == code).count()
    summary["unmonitored"] = (
        db.query(Device)
        .outerjoin(DeviceMonitoringState)
        .filter(or_(DeviceMonitoringState.device_id.is_(None), DeviceMonitoringState.monitoring_enabled.is_(False)))
        .count()
    )
    return summary


def monitoring_payload(device: Device, now: datetime | None = None) -> dict[str, Any]:
    state = device.monitoring_state
    code = state.status_code if state else status_code(device.status)
    stale = is_stale(state, now)
    pending = bool(state and state.monitoring_enabled and not state.last_seen_at)
    effective = "offline" if stale else code
    return {
        "monitoring_enabled": bool(state.monitoring_enabled) if state else False,
        "heartbeat_timeout_minutes": state.heartbeat_timeout_minutes if state else 15,
        "status_code": code,
        "effective_status_code": effective,
        "status_label": status_label(code),
        "effective_status_label": status_label(effective),
        "alarm_code": state.alarm_code if state else default_alarm_code(device.status),
        "status_message": state.message if state else "",
        "status_source": state.status_source if state else "manual",
        "last_seen_at": state.last_seen_at.replace(tzinfo=timezone.utc).isoformat() if state and state.last_seen_at else None,
        "status_observed_at": state.status_observed_at.replace(tzinfo=timezone.utc).isoformat() if state and state.status_observed_at else None,
        "catalog_updated_at": state.catalog_updated_at.replace(tzinfo=timezone.utc).isoformat() if state and state.catalog_updated_at else None,
        "stale": stale,
        "pending_first_report": pending,
    }


def normalize_observed_at(value: datetime) -> datetime:
    if value.tzinfo is None:
        raise HTTPException(status_code=422, detail="observed_at must include a timezone")
    return value.astimezone(timezone.utc).replace(tzinfo=None)


def generate_integration_key() -> tuple[str, str, str]:
    key = f"pm_live_{secrets.token_urlsafe(32)}"
    return key, key[:16], hashlib.sha256(key.encode("utf-8")).hexdigest()


def ip_allowed(raw_allowlist: str, address: str) -> bool:
    entries = [item.strip() for item in str(raw_allowlist or "").replace("\n", ",").split(",") if item.strip()]
    if not entries:
        return True
    try:
        client = ipaddress.ip_address(address)
    except ValueError:
        return False
    for entry in entries:
        try:
            network = ipaddress.ip_network(entry, strict=False)
        except ValueError:
            continue
        if client in network:
            return True
    return False


def require_integration_credential(db: Session, request: Request) -> IntegrationCredential:
    authorization = request.headers.get("authorization", "")
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing integration API key")
    supplied = authorization[7:].strip()
    supplied_hash = hashlib.sha256(supplied.encode("utf-8")).hexdigest()
    credential = db.query(IntegrationCredential).filter(IntegrationCredential.id == 1).first()
    if not credential or not credential.key_hash or not secrets.compare_digest(credential.key_hash, supplied_hash):
        raise HTTPException(status_code=401, detail="Invalid integration API key")
    address = request_ip(request)
    if not ip_allowed(credential.ip_allowlist, address):
        raise HTTPException(status_code=403, detail="Source IP is not allowed")
    now = utcnow()
    if not credential.last_used_at or (now - credential.last_used_at).total_seconds() >= 60:
        credential.last_used_at = now
        credential.last_used_ip = address
        db.commit()
    return credential


def find_device_by_serial(db: Session, serial_number: str) -> Device | None:
    serial = serial_number.strip()
    return db.query(Device).filter(func.lower(Device.serial_number) == serial.lower()).first()
