from __future__ import annotations

from datetime import datetime, timezone
import ipaddress
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session, joinedload

from .audit import record_audit, request_ip
from .database import get_db
from .device_monitoring import (
    STATUS_LABELS,
    find_device_by_serial,
    generate_integration_key,
    monitoring_payload,
    monitoring_state_for,
    normalize_observed_at,
    require_integration_credential,
    pending_sql_condition,
    stale_sql_condition,
    status_label,
    utcnow,
)
from .models import Device, DeviceMonitoringState, DeviceStatusEvent, IntegrationCredential
from .security import account_from_token, bearer_token, require_permission


router = APIRouter(tags=["device-integration"])


class MonitoringSettings(BaseModel):
    monitoring_enabled: bool
    heartbeat_timeout_minutes: int = Field(default=15, ge=5, le=1440)


class AllowlistSettings(BaseModel):
    ip_allowlist: str = ""


class DeviceStatusInput(BaseModel):
    status: str
    observed_at: datetime
    alarm_code: str = Field(default="", max_length=128)
    message: str = Field(default="", max_length=1000)


class BatchStatusItem(DeviceStatusInput):
    serial_number: str = Field(min_length=1, max_length=128)


class BatchStatusInput(BaseModel):
    items: list[BatchStatusItem] = Field(min_length=1, max_length=500)


def internal_account(db: Session, authorization: str | None):
    return account_from_token(db, bearer_token(authorization))


def integration_settings_payload(credential: IntegrationCredential | None) -> dict[str, Any]:
    return {
        "configured": bool(credential and credential.key_hash),
        "key_prefix": credential.key_prefix if credential else "",
        "ip_allowlist": credential.ip_allowlist if credential else "",
        "created_by": credential.created_by if credential else "",
        "created_at": credential.created_at.replace(tzinfo=timezone.utc).isoformat() if credential else None,
        "last_used_at": credential.last_used_at.replace(tzinfo=timezone.utc).isoformat() if credential and credential.last_used_at else None,
        "last_used_ip": credential.last_used_ip if credential else "",
    }


@router.get("/api/integration-settings/device-monitoring")
def get_integration_settings(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = internal_account(db, authorization)
    require_permission(account, "IntegrationManage:ListAll")
    credential = db.query(IntegrationCredential).filter(IntegrationCredential.id == 1).first()
    return integration_settings_payload(credential)


@router.post("/api/integration-settings/device-monitoring/rotate-key")
def rotate_integration_key(
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = internal_account(db, authorization)
    require_permission(account, "IntegrationManage:RotateKey")
    raw_key, prefix, key_hash = generate_integration_key()
    credential = db.query(IntegrationCredential).filter(IntegrationCredential.id == 1).first()
    if not credential:
        credential = IntegrationCredential(id=1)
        db.add(credential)
    credential.key_hash = key_hash
    credential.key_prefix = prefix
    credential.created_by = account.name
    credential.created_at = utcnow()
    credential.last_used_at = None
    credential.last_used_ip = ""
    db.commit()
    record_audit(db, account, action="rotate_api_key", module_key="device_integration", target_type="integration_key", target_label=prefix, request=request)
    return {**integration_settings_payload(credential), "api_key": raw_key}


@router.put("/api/integration-settings/device-monitoring/allowlist")
def update_integration_allowlist(
    payload: AllowlistSettings,
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = internal_account(db, authorization)
    require_permission(account, "IntegrationManage:RotateKey")
    credential = db.query(IntegrationCredential).filter(IntegrationCredential.id == 1).first()
    if not credential:
        raise HTTPException(status_code=409, detail="Generate an API key first")
    entries = [item.strip() for item in payload.ip_allowlist.replace("\n", ",").split(",") if item.strip()]
    for entry in entries:
        try:
            ipaddress.ip_network(entry, strict=False)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=f"Invalid IP or CIDR: {entry}") from exc
    credential.ip_allowlist = "\n".join(entries)
    db.commit()
    record_audit(db, account, action="update_api_allowlist", module_key="device_integration", target_type="integration_key", target_label=credential.key_prefix, request=request)
    return integration_settings_payload(credential)


@router.get("/api/integration-settings/device-monitoring/openapi.json")
def integration_openapi(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = internal_account(db, authorization)
    require_permission(account, "IntegrationManage:ListAll")
    return {
        "openapi": "3.1.0",
        "info": {"title": "Property Device Monitoring API", "version": "1.0.0"},
        "servers": [{"url": "https://pm.cloud.vbell.com.tw"}],
        "components": {
            "securitySchemes": {"bearerAuth": {"type": "http", "scheme": "bearer", "description": "Shared API key"}},
            "schemas": {
                "StatusReport": {
                    "type": "object",
                    "required": ["status", "observed_at"],
                    "properties": {
                        "status": {"type": "string", "enum": list(STATUS_LABELS)},
                        "observed_at": {"type": "string", "format": "date-time", "description": "Timezone is required"},
                        "alarm_code": {"type": "string", "maxLength": 128},
                        "message": {"type": "string", "maxLength": 1000},
                    },
                },
                "BatchStatusReport": {
                    "allOf": [
                        {"$ref": "#/components/schemas/StatusReport"},
                        {"type": "object", "required": ["serial_number"], "properties": {"serial_number": {"type": "string", "maxLength": 128}}},
                    ]
                },
            },
        },
        "security": [{"bearerAuth": []}],
        "paths": {
            "/api/integrations/v1/devices": {
                "get": {
                    "summary": "List monitored devices",
                    "parameters": [
                        {"name": "page", "in": "query", "schema": {"type": "integer", "minimum": 1, "default": 1}},
                        {"name": "page_size", "in": "query", "schema": {"type": "integer", "minimum": 1, "maximum": 500, "default": 100}},
                        {"name": "q", "in": "query", "schema": {"type": "string"}},
                        {"name": "status", "in": "query", "schema": {"type": "string", "enum": [*STATUS_LABELS, "stale", "pending"]}},
                        {"name": "changed_since", "in": "query", "schema": {"type": "string", "format": "date-time"}},
                    ],
                    "responses": {"200": {"description": "Paged monitored devices"}, "401": {"description": "Invalid API key"}},
                }
            },
            "/api/integrations/v1/devices/{serial_number}/status": {
                "patch": {
                    "summary": "Report status and heartbeat",
                    "parameters": [{"name": "serial_number", "in": "path", "required": True, "schema": {"type": "string"}}],
                    "requestBody": {"required": True, "content": {"application/json": {"schema": {"$ref": "#/components/schemas/StatusReport"}}}},
                    "responses": {"200": {"description": "Updated or unchanged"}, "404": {"description": "Unknown serial number"}, "409": {"description": "Monitoring disabled or older event"}},
                }
            },
            "/api/integrations/v1/device-status/batch": {
                "post": {
                    "summary": "Report status and heartbeat in batches of up to 500",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "required": ["items"],
                                    "properties": {
                                        "items": {
                                            "type": "array",
                                            "minItems": 1,
                                            "maxItems": 500,
                                            "items": {"$ref": "#/components/schemas/BatchStatusReport"},
                                        }
                                    },
                                }
                            }
                        },
                    },
                    "responses": {"200": {"description": "Per-device results"}},
                }
            },
        },
        "x-status-codes": STATUS_LABELS,
    }


@router.put("/api/device-monitoring/{device_id}")
def configure_device_monitoring(
    device_id: int,
    payload: MonitoringSettings,
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = internal_account(db, authorization)
    require_permission(account, "DeviceManage:ConfigureMonitoring")
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    state = monitoring_state_for(db, device, create=True)
    state.monitoring_enabled = payload.monitoring_enabled
    state.heartbeat_timeout_minutes = payload.heartbeat_timeout_minutes
    state.catalog_updated_at = utcnow()
    db.commit()
    record_audit(db, account, action="configure_monitoring", module_key="devices", target_type="device", target_id=device.id, target_label=device.device_name, request=request)
    return monitoring_payload(device)


@router.get("/api/device-monitoring/{device_id}/history")
def device_status_history(
    device_id: int,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = internal_account(db, authorization)
    require_permission(account, "DeviceManage:ListAll")
    query = db.query(DeviceStatusEvent).filter(DeviceStatusEvent.device_id == device_id)
    total = query.count()
    events = query.order_by(DeviceStatusEvent.observed_at.desc(), DeviceStatusEvent.id.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [
            {
                "id": item.id,
                "status_code": item.status_code,
                "alarm_code": item.alarm_code,
                "message": item.message,
                "source": item.source,
                "observed_at": item.observed_at.replace(tzinfo=timezone.utc).isoformat(),
                "received_at": item.received_at.replace(tzinfo=timezone.utc).isoformat(),
            }
            for item in events
        ],
        "pagination": {"page": page, "page_size": page_size, "total": total, "total_pages": max(1, (total + page_size - 1) // page_size)},
    }


def external_device_payload(device: Device) -> dict[str, Any]:
    return {
        "serial_number": device.serial_number,
        "device_code": device.device_code,
        "device_name": device.device_name,
        "floor": {"id": device.floor_id, "name": device.floor.name if device.floor else ""},
        "space": {"id": device.space_id, "name": device.space.name if device.space else "", "code": device.space.space_code if device.space else ""},
        "monitoring": monitoring_payload(device),
    }


@router.get("/api/integrations/v1/devices")
def list_integration_devices(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=500),
    q: str = Query(default="", max_length=200),
    status: str = Query(default="", max_length=32),
    changed_since: datetime | None = Query(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    require_integration_credential(db, request)
    query = (
        db.query(Device)
        .join(DeviceMonitoringState)
        .options(joinedload(Device.monitoring_state), joinedload(Device.floor), joinedload(Device.space))
        .filter(DeviceMonitoringState.monitoring_enabled.is_(True))
    )
    if q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(or_(Device.serial_number.ilike(pattern), Device.device_code.ilike(pattern), Device.device_name.ilike(pattern)))
    if status:
        stale = stale_sql_condition()
        pending = pending_sql_condition()
        if status == "stale":
            query = query.filter(stale)
        elif status == "pending":
            query = query.filter(pending)
        elif status == "offline":
            query = query.filter(or_(stale, and_(~stale, ~pending, DeviceMonitoringState.status_code == "offline")))
        elif status in STATUS_LABELS:
            query = query.filter(~stale, ~pending, DeviceMonitoringState.status_code == status)
    if changed_since:
        changed = normalize_observed_at(changed_since)
        query = query.filter(DeviceMonitoringState.catalog_updated_at >= changed)
    total = query.count()
    devices = query.order_by(Device.id).offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [external_device_payload(device) for device in devices],
        "pagination": {"page": page, "page_size": page_size, "total": total, "total_pages": max(1, (total + page_size - 1) // page_size)},
    }


def apply_status(db: Session, request: Request, serial_number: str, payload: DeviceStatusInput) -> dict[str, Any]:
    device = find_device_by_serial(db, serial_number)
    if not device:
        raise HTTPException(status_code=404, detail="Device serial number not found")
    state = monitoring_state_for(db, device, create=True)
    if not state.monitoring_enabled:
        raise HTTPException(status_code=409, detail="External monitoring is not enabled for this device")
    if payload.status not in STATUS_LABELS:
        raise HTTPException(status_code=422, detail=f"Unsupported status: {payload.status}")
    observed = normalize_observed_at(payload.observed_at)
    now = utcnow()
    state.last_seen_at = now
    changed = (state.status_code, state.alarm_code, state.message) != (payload.status, payload.alarm_code, payload.message)
    if state.status_observed_at and observed < state.status_observed_at:
        db.commit()
        raise HTTPException(status_code=409, detail="Older status event was ignored")
    if state.status_observed_at and observed == state.status_observed_at and changed:
        db.commit()
        raise HTTPException(status_code=409, detail="Conflicting status event at the same observed_at was ignored")
    state.status_code = payload.status
    state.alarm_code = payload.alarm_code
    state.message = payload.message
    state.status_source = "device_api"
    state.status_observed_at = observed
    device.status = status_label(payload.status)
    if changed:
        state.catalog_updated_at = now
        db.add(DeviceStatusEvent(device_id=device.id, status_code=payload.status, alarm_code=payload.alarm_code, message=payload.message, source="device_api", observed_at=observed, received_at=now))
    db.commit()
    if changed:
        record_audit(
            db,
            None,
            action="device_status_update",
            module_key="devices",
            target_type="device",
            target_id=device.id,
            target_label=f"{device.device_name} / {device.serial_number}",
            request=request,
            actor_account="device_api",
            actor_name="Device Monitoring API",
        )
    return {"serial_number": device.serial_number, "result": "updated" if changed else "unchanged", "monitoring": monitoring_payload(device)}


@router.patch("/api/integrations/v1/devices/{serial_number}/status")
def update_integration_device_status(
    serial_number: str,
    payload: DeviceStatusInput,
    request: Request,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    require_integration_credential(db, request)
    return apply_status(db, request, serial_number, payload)


@router.post("/api/integrations/v1/device-status/batch")
def batch_integration_device_status(
    payload: BatchStatusInput,
    request: Request,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    require_integration_credential(db, request)
    results: list[dict[str, Any]] = []
    for item in payload.items:
        try:
            result = apply_status(db, request, item.serial_number, DeviceStatusInput(**item.model_dump(exclude={"serial_number"})))
            results.append(result)
        except HTTPException as error:
            db.rollback()
            results.append({"serial_number": item.serial_number, "result": "error", "status_code": error.status_code, "message": error.detail})
    return {
        "updated": sum(item.get("result") == "updated" for item in results),
        "unchanged": sum(item.get("result") == "unchanged" for item in results),
        "errors": sum(item.get("result") == "error" for item in results),
        "results": results,
    }
