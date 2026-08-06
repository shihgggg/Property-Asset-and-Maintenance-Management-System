from __future__ import annotations

import json
from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, Header, Request
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .audit import record_audit
from .catalog import DOCUMENT_SERVICES, RECORD_MODULES
from .database import get_db
from .device_monitoring import default_alarm_code, status_code, utcnow
from .models import (
    Account,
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
)
from .routes_cgi import device_codes, space_code, split_permissions
from .routes_records import has_record_permission
from .security import account_from_token, bearer_token, hash_password, permissions_for, require_permission, truthy


router = APIRouter(prefix="/api/list-data", tags=["list-import"])

DOCUMENT_PAGE_KEYS = {
    "assetRegulations": "asset_regulation",
    "contractorRegulations": "contractor_regulation",
    "crmp": "crmp",
    "ltmp": "ltmp",
}
RECORD_PAGE_KEYS = {key: key for key in RECORD_MODULES}
RECORD_PAGE_KEYS["maintenanceRegulations"] = "maintenance_requests"


class ImportPayload(BaseModel):
    rows: list[dict[str, Any]] = Field(min_length=1, max_length=20_000)


def current_account(db: Session, authorization: str | None) -> Account:
    return account_from_token(db, bearer_token(authorization))


def clean_row(row: dict[str, Any]) -> dict[str, Any]:
    return {str(key): value for key, value in row.items() if key != "__raw"}


def as_int(value: Any, field: str) -> int:
    try:
        return int(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{field} must be an integer") from exc


def required_text(row: dict[str, Any], field: str) -> str:
    value = str(row.get(field) or "").strip()
    if not value:
        raise ValueError(f"{field} is required")
    return value


def find_by_id(db: Session, model: type, row: dict[str, Any]):
    if not str(row.get("id") or "").strip():
        return None
    item = db.query(model).filter(model.id == as_int(row["id"], "id")).first()
    if not item:
        raise ValueError("id does not exist")
    return item


SIMPLE_IMPORTS: dict[str, dict[str, Any]] = {
    "floors": {
        "model": Floor,
        "fields": ["name", "short_code", "description"],
        "required": ["name", "short_code"],
        "find": "short_code",
        "create": "FloorManage:AddFloor",
        "update": "FloorManage:UpdateFloor",
    },
    "spaceTypes": {
        "model": SpaceType,
        "fields": ["name", "short_code"],
        "required": ["name", "short_code"],
        "find": "short_code",
        "create": "SpaceTypeManage:AddSpaceType",
        "update": "SpaceTypeManage:UpdateSpaceType",
    },
    "systemCategories": {
        "model": SystemCategory,
        "fields": ["name", "short_code", "description"],
        "required": ["name", "short_code"],
        "find": "short_code",
        "create": "SystemCategoryManage:AddCategory",
        "update": "SystemCategoryManage:UpdateCategory",
    },
    "deviceTypes": {
        "model": DeviceType,
        "fields": ["name", "short_code", "description"],
        "required": ["name", "short_code"],
        "find": "short_code",
        "create": "DeviceTypeManage:AddDeviceType",
        "update": "DeviceTypeManage:UpdateDeviceType",
    },
}


def import_simple(db: Session, account: Account, module_key: str, row: dict[str, Any]) -> str:
    config = SIMPLE_IMPORTS[module_key]
    model = config["model"]
    item = find_by_id(db, model, row)
    unique_value = str(row.get(config["find"]) or "").strip()
    if not item and unique_value:
        item = db.query(model).filter(getattr(model, config["find"]).ilike(unique_value)).first()
    action = "updated" if item else "created"
    require_permission(account, config["update"] if item else config["create"])
    if not item:
        for field in config["required"]:
            required_text(row, field)
        item = model()
        db.add(item)
    for field in config["fields"]:
        if field in row:
            value = str(row[field] or "").strip() if field != "description" else str(row[field] or "")
            setattr(item, field, value)
    for field in config["required"]:
        if not str(getattr(item, field, "") or "").strip():
            raise ValueError(f"{field} is required")
    return action


def import_space(db: Session, account: Account, row: dict[str, Any]) -> str:
    item = find_by_id(db, Space, row)
    if not item and str(row.get("space_code") or "").strip():
        item = db.query(Space).filter(Space.space_code.ilike(str(row["space_code"]).strip())).first()
    action = "updated" if item else "created"
    require_permission(account, "SpaceManage:UpdateSpace" if item else "SpaceManage:AddSpace")
    if not item:
        item = Space(name="", type=0, floor_id=0, short_code="", description="", rent=False, rent_price_info="", space_code="")
        db.add(item)
    text_fields = ["name", "short_code", "description", "rent_price_info"]
    for field in text_fields:
        if field in row:
            setattr(item, field, str(row[field] or "").strip() if field != "description" else str(row[field] or ""))
    for field in ["type", "floor_id"]:
        if field in row and str(row[field]).strip():
            setattr(item, field, as_int(row[field], field))
    if "rent" in row:
        item.rent = truthy(row["rent"])
    for field in ["name", "short_code"]:
        if not str(getattr(item, field, "") or "").strip():
            raise ValueError(f"{field} is required")
    if not item.type or not item.floor_id:
        raise ValueError("type and floor_id are required")
    item.space_code = space_code(db, item.floor_id, item.type, item.short_code)
    return action


def import_device(db: Session, account: Account, row: dict[str, Any]) -> str:
    item = find_by_id(db, Device, row)
    serial = str(row.get("serial_number") or "").strip()
    if not item and serial:
        item = db.query(Device).filter(Device.serial_number.ilike(serial)).first()
    if not item and str(row.get("device_code") or "").strip():
        item = db.query(Device).filter(Device.device_code.ilike(str(row["device_code"]).strip())).first()
    action = "updated" if item else "created"
    require_permission(account, "DeviceManage:UpdateDevice" if item else "DeviceManage:AddDevice")
    if not item:
        item = Device(
            floor_id=0,
            space_id=0,
            serial_number="",
            short_code="",
            device_code="",
            system_category_id=0,
            device_type=0,
            device_name="",
            description="",
            status="正常运转",
        )
        db.add(item)
    mappings = {"name": "device_name"}
    for source, target in mappings.items():
        if source in row:
            setattr(item, target, str(row[source] or "").strip())
    for field in ["serial_number", "description", "status"]:
        if field in row:
            setattr(item, field, str(row[field] or "").strip())
    for field in ["space_id", "system_category_id", "device_type"]:
        if field in row and str(row[field]).strip():
            setattr(item, field, as_int(row[field], field))
    if not item.device_name or not item.serial_number:
        raise ValueError("name and serial_number are required")
    if not item.space_id or not item.system_category_id or not item.device_type:
        raise ValueError("space_id, system_category_id and device_type are required")
    item.floor_id, item.short_code, item.device_code = device_codes(
        db, item.space_id, item.system_category_id, item.device_type, item.serial_number
    )
    state = item.monitoring_state
    if not state:
        state = DeviceMonitoringState(device=item)
        db.add(state)
    if "monitoring_enabled" in row:
        require_permission(account, "DeviceManage:ConfigureMonitoring")
        state.monitoring_enabled = truthy(row["monitoring_enabled"])
    if "heartbeat_timeout_minutes" in row and str(row["heartbeat_timeout_minutes"]).strip():
        require_permission(account, "DeviceManage:ConfigureMonitoring")
        timeout = as_int(row["heartbeat_timeout_minutes"], "heartbeat_timeout_minutes")
        if timeout < 5 or timeout > 1440:
            raise ValueError("heartbeat_timeout_minutes must be between 5 and 1440")
        state.heartbeat_timeout_minutes = timeout
    state.status_code = status_code(item.status)
    state.alarm_code = default_alarm_code(item.status)
    state.status_source = "manual"
    state.catalog_updated_at = utcnow()
    return action


def import_policy(db: Session, account: Account, row: dict[str, Any]) -> str:
    item = find_by_id(db, Policy, row)
    name = str(row.get("name") or "").strip()
    if not item and name:
        item = db.query(Policy).filter(Policy.name.ilike(name)).first()
    action = "updated" if item else "created"
    require_permission(account, "PolicyManage:UpdatePolicy" if item else "PolicyManage:CreatePolicy")
    if not item:
        if not name:
            raise ValueError("name is required")
        item = Policy(name=name, description="", permissions_csv="")
        db.add(item)
    if "name" in row and name:
        item.name = name
    if "description" in row:
        item.description = str(row["description"] or "")
    if "permissions" in row:
        require_permission(account, "PolicyManage:AddPermission")
        raw = row["permissions"]
        permissions = raw if isinstance(raw, list) else split_permissions(str(raw or ""))
        item.permissions_csv = ",".join(sorted({str(permission).strip() for permission in permissions if str(permission).strip()}))
    if action == "created" and not item.permissions_csv:
        raise ValueError("permissions is required for a new role")
    return action


def import_account(db: Session, account: Account, row: dict[str, Any]) -> str:
    item = find_by_id(db, Account, row)
    login = str(row.get("account") or "").strip()
    if not item and login:
        item = db.query(Account).filter(Account.account.ilike(login)).first()
    action = "updated" if item else "created"
    require_permission(account, "AccountManage:UpdateAccount" if item else "AccountManage:CreateAccount")
    if not item:
        password = required_text(row, "password")
        if not row.get("policies"):
            raise ValueError("policies is required for a new account")
        item = Account(
            name=str(row.get("name") or login).strip(),
            account=required_text(row, "account"),
            password_hash=hash_password(password),
            password_plain=password,
            description="",
            enable=True,
        )
        db.add(item)
    for field in ["name", "account", "description"]:
        if field in row:
            setattr(item, field, str(row[field] or "").strip() if field != "description" else str(row[field] or ""))
    if "enable" in row:
        item.enable = truthy(row["enable"], default=True)
    password = str(row.get("password") or "")
    if "password" in row and password:
        item.password_hash = hash_password(password)
        item.password_plain = password
    if "policies" in row:
        require_permission(account, "AccountManage:AssignPolicy")
        raw_ids = row["policies"] if isinstance(row["policies"], list) else str(row["policies"] or "").split(",")
        ids = [as_int(value, "policies") for value in raw_ids if str(value).strip()]
        roles = db.query(Policy).filter(Policy.id.in_(ids)).all() if ids else []
        if len(roles) != len(set(ids)):
            raise ValueError("one or more policies do not exist")
        item.policies = roles
    if not item.name or not item.account:
        raise ValueError("name and account are required")
    return action


def import_document(db: Session, account: Account, page_key: str, row: dict[str, Any]) -> str:
    service_key = DOCUMENT_PAGE_KEYS[page_key]
    config = next(item for item in DOCUMENT_SERVICES.values() if item["key"] == service_key)
    require_permission(account, config["update_permission"])
    if not str(row.get("id") or "").strip():
        raise ValueError("id is required; upload new files from the New File action")
    item = db.query(ManagedDocument).filter(
        ManagedDocument.id == as_int(row["id"], "id"), ManagedDocument.service_key == service_key
    ).first()
    if not item:
        raise ValueError("document id does not exist")
    for field in ["title", "description"]:
        if field in row:
            setattr(item, field, str(row[field] or ""))
    if "tag" in row and str(row["tag"]).strip():
        tag_id = as_int(row["tag"], "tag")
        if tag_id and not db.query(DocumentTag).filter(DocumentTag.id == tag_id, DocumentTag.service_key == service_key).first():
            raise ValueError("tag does not exist for this document module")
        item.tag = tag_id
    if not item.title.strip():
        raise ValueError("title is required")
    return "updated"


def import_record(db: Session, account: Account, page_key: str, row: dict[str, Any]) -> tuple[str, ModuleRecord]:
    module_key = RECORD_PAGE_KEYS[page_key]
    config = RECORD_MODULES[module_key]
    item = None
    if str(row.get("id") or "").strip():
        item = db.query(ModuleRecord).filter(
            ModuleRecord.id == as_int(row["id"], "id"), ModuleRecord.module_key == module_key
        ).first()
        if not item:
            raise ValueError("id does not exist")
    if not item and module_key == "maintenance_requests" and str(row.get("request_no") or "").strip():
        request_no = str(row["request_no"]).strip()
        item = db.query(ModuleRecord).filter(
            ModuleRecord.module_key == module_key,
            func.json_extract(ModuleRecord.data_json, "$.request_no") == request_no,
        ).first()
    action = "updated" if item else "created"
    permission_action = "update" if item else "create"
    if not has_record_permission(account, config, permission_action):
        require_permission(account, config.get("permissions", {}).get(permission_action) or f"ModuleRecords:{'Update' if item else 'Create'}")
    allowed = {field["name"] for field in config.get("fields", [])}
    values = {key: value for key, value in row.items() if key in allowed}
    if item:
        data = json.loads(item.data_json or "{}")
        data.update(values)
        item.data_json = json.dumps(data, ensure_ascii=False)
        item.updated_at = datetime.utcnow()
        item.user = account.name
    else:
        item = ModuleRecord(module_key=module_key, data_json=json.dumps(values, ensure_ascii=False), user=account.name)
        db.add(item)
    return action, item


@router.post("/{module_key}/import")
def import_list_data(
    module_key: str,
    payload: ImportPayload,
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    account = current_account(db, authorization)
    allowed_modules = set(SIMPLE_IMPORTS) | {"spaces", "devices", "policies", "accounts"} | set(DOCUMENT_PAGE_KEYS) | set(RECORD_PAGE_KEYS)
    if module_key not in allowed_modules:
        return {"created": 0, "updated": 0, "skipped": 0, "errors": [{"row": 0, "message": "Unsupported import module"}], "committed": False}

    result: dict[str, Any] = {"created": 0, "updated": 0, "skipped": 0, "errors": [], "committed": False}
    created_repairs: list[ModuleRecord] = []
    with db.no_autoflush:
        for index, raw_row in enumerate(payload.rows, start=2):
            row = clean_row(raw_row)
            if not any(str(value or "").strip() for value in row.values()):
                result["skipped"] += 1
                continue
            try:
                if module_key in SIMPLE_IMPORTS:
                    action = import_simple(db, account, module_key, row)
                elif module_key == "spaces":
                    action = import_space(db, account, row)
                elif module_key == "devices":
                    action = import_device(db, account, row)
                elif module_key == "policies":
                    action = import_policy(db, account, row)
                elif module_key == "accounts":
                    action = import_account(db, account, row)
                elif module_key in DOCUMENT_PAGE_KEYS:
                    action = import_document(db, account, module_key, row)
                else:
                    action, record = import_record(db, account, module_key, row)
                    if action == "created" and record.module_key == "maintenance_requests":
                        created_repairs.append(record)
                result[action] += 1
            except Exception as error:
                result["errors"].append({"row": index, "message": str(getattr(error, "detail", error))})

    if result["errors"]:
        db.rollback()
        return result
    try:
        db.flush()
        for record in created_repairs:
            data = json.loads(record.data_json or "{}")
            if not data.get("request_no"):
                date_part = str(data.get("request_date") or record.created_at.date().isoformat()).replace("-", "")[:8]
                data["request_no"] = f"MR-{date_part}-{record.id:04d}"
                record.data_json = json.dumps(data, ensure_ascii=False)
        db.commit()
    except IntegrityError as error:
        db.rollback()
        result["errors"].append({"row": 0, "message": "Duplicate or invalid data in workbook"})
        return result

    result["committed"] = True
    record_audit(
        db,
        account,
        action="import",
        module_key=module_key,
        target_type="workbook",
        target_label=f"{len(payload.rows)} rows",
        request=request,
    )
    return result
