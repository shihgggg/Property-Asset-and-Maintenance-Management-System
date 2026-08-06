from __future__ import annotations

import json
import re
import time
from pathlib import Path
from typing import Any, Callable

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .audit import SERVICE_MODULE_KEYS, record_audit
from .catalog import DOCUMENT_SERVICES
from .database import BACKEND_ROOT, STORAGE_DIR, get_db
from .device_monitoring import default_alarm_code, monitoring_payload, monitoring_state_for, status_code, status_label, utcnow
from .models import (
    Account,
    Device,
    DeviceStatusEvent,
    DeviceType,
    DocumentTag,
    Floor,
    ManagedDocument,
    Policy,
    Space,
    SpaceType,
    SystemCategory,
)
from .security import (
    ACCESS_SECONDS,
    account_from_token,
    bearer_token,
    create_session,
    extract_params,
    hash_password,
    permissions_for,
    refresh_session,
    require_permission,
    truthy,
    verify_password,
)


router = APIRouter()


def versioned(**payload: Any) -> dict[str, Any]:
    return {"version": "1.0.0", **payload}


def required(params: dict[str, Any], key: str) -> str:
    value = params.get(key)
    if value is None or value == "":
        raise HTTPException(status_code=400, detail=f"Missing parameter: {key}")
    return str(value)


def optional(params: dict[str, Any], key: str, default: str = "") -> str:
    value = params.get(key)
    return default if value is None else str(value)


def required_int(params: dict[str, Any], key: str) -> int:
    try:
        return int(required(params, key))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid integer: {key}") from exc


def current_account(db: Session, request: Request) -> Account:
    return account_from_token(db, bearer_token(request.headers.get("authorization")))


def commit(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Duplicated or invalid data") from exc


def split_permissions(raw: str) -> list[str]:
    return [item.strip() for item in raw.split(",") if item.strip()]


def serialize_policy(policy: Policy) -> dict[str, Any]:
    return {
        "id": policy.id,
        "name": policy.name,
        "permissions": split_permissions(policy.permissions_csv),
        "description": policy.description or "",
    }


def serialize_account(account: Account) -> dict[str, Any]:
    return {
        "id": account.id,
        "name": account.name,
        "account": account.account,
        "password": account.password_plain,
        "policies": [policy.id for policy in account.policies],
        "description": account.description or "",
        "enable": bool(account.enable),
    }


def serialize_floor(item: Floor) -> dict[str, Any]:
    return {"id": item.id, "name": item.name, "short_code": item.short_code, "description": item.description or ""}


def serialize_space_type(item: SpaceType) -> dict[str, Any]:
    return {"id": item.id, "name": item.name, "short_code": item.short_code}


def serialize_category(item: SystemCategory) -> dict[str, Any]:
    return {"id": item.id, "name": item.name, "short_code": item.short_code, "description": item.description or ""}


def serialize_device_type(item: DeviceType) -> dict[str, Any]:
    return {"id": item.id, "name": item.name, "short_code": item.short_code, "description": item.description or ""}


def serialize_space(item: Space) -> dict[str, Any]:
    return {
        "id": item.id,
        "name": item.name,
        "type": item.type,
        "floor_id": item.floor_id,
        "short_code": item.short_code,
        "description": item.description or "",
        "rent": bool(item.rent),
        "rent_price_info": item.rent_price_info or "",
        "space_code": item.space_code,
    }


def serialize_device(item: Device) -> dict[str, Any]:
    return {
        "id": item.id,
        "floor_id": item.floor_id,
        "space_id": item.space_id,
        "serial_number": item.serial_number,
        "short_code": item.short_code,
        "device_code": item.device_code,
        "system_category_id": item.system_category_id,
        "device_type": item.device_type,
        "device_name": item.device_name,
        "description": item.description or "",
        "status": item.status,
        **monitoring_payload(item),
    }


def compact_requested(params: dict[str, Any]) -> bool:
    return truthy(params.get("compact"))


def list_payload(db: Session, model: type, serializer: Callable[[Any], dict[str, Any]], list_key: str) -> dict[str, Any]:
    return versioned(**{list_key: [serializer(item) for item in db.query(model).order_by(model.id).all()]})


SIMPLE_SERVICES: dict[str, dict[str, Any]] = {
    "FloorManageService": {
        "model": Floor,
        "list_key": "floor_list",
        "serializer": serialize_floor,
        "fields": ["name", "short_code", "description"],
        "required": ["name", "short_code"],
        "permissions": {"load": "FloorManage:ListAll", "add": "FloorManage:AddFloor", "update": "FloorManage:UpdateFloor", "remove": "FloorManage:RemoveFloor"},
    },
    "SpaceTypeManageService": {
        "model": SpaceType,
        "list_key": "space_type_list",
        "serializer": serialize_space_type,
        "fields": ["name", "short_code"],
        "required": ["name", "short_code"],
        "permissions": {"load": "SpaceTypeManage:ListAll", "add": "SpaceTypeManage:AddSpaceType", "update": "SpaceTypeManage:UpdateSpaceType", "remove": "SpaceTypeManage:RemoveSpaceType"},
    },
    "SystemCategoryManageService": {
        "model": SystemCategory,
        "list_key": "category_list",
        "serializer": serialize_category,
        "fields": ["name", "short_code", "description"],
        "required": ["name", "short_code"],
        "permissions": {"load": "SystemCategoryManage:ListAll", "add": "SystemCategoryManage:AddCategory", "update": "SystemCategoryManage:UpdateCategory", "remove": "SystemCategoryManage:RemoveCategory"},
    },
    "DeviceTypeManageService": {
        "model": DeviceType,
        "list_key": "device_type_list",
        "serializer": serialize_device_type,
        "fields": ["name", "short_code", "description"],
        "required": ["name", "short_code"],
        "permissions": {"load": "DeviceTypeManage:ListAll", "add": "DeviceTypeManage:AddDeviceType", "update": "DeviceTypeManage:UpdateDeviceType", "remove": "DeviceTypeManage:RemoveDeviceType"},
    },
}


def query_one(db: Session, model: type, item_id: int):
    item = db.query(model).filter(model.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


def space_code(db: Session, floor_id: int, type_id: int, short_code: str) -> str:
    floor = query_one(db, Floor, floor_id)
    space_type = query_one(db, SpaceType, type_id)
    return f"{floor.short_code}-{space_type.short_code}{short_code}"


def device_codes(db: Session, space_id: int, system_category_id: int, device_type_id: int, serial_number: str) -> tuple[int, str, str]:
    space = query_one(db, Space, space_id)
    category = query_one(db, SystemCategory, system_category_id)
    device_type = query_one(db, DeviceType, device_type_id)
    short_code = f"{category.short_code}-{device_type.short_code}-{serial_number}"
    return space.floor_id, short_code, f"{space.space_code}-{short_code}"


async def handle_login(db: Session, request: Request) -> Any:
    params = await extract_params(request)
    action = params.get("action", "login")

    if action == "login":
        requested_account = required(params, "account")
        account = db.query(Account).filter(Account.account == requested_account).first()
        if not account or not account.enable or not verify_password(required(params, "password"), account.password_hash):
            record_audit(
                db,
                None,
                action="login_failed",
                module_key="authentication",
                target_type="account",
                target_label=requested_account,
                request=request,
                actor_account=requested_account,
                actor_name=requested_account,
            )
            raise HTTPException(status_code=401, detail="Invalid account or password")
        session = create_session(db, account)
        record_audit(
            db,
            account,
            action="login",
            module_key="authentication",
            target_type="account",
            target_id=account.id,
            target_label=account.name,
            request=request,
        )
        return versioned(
            token=session.access_token,
            refresh_token=session.refresh_token,
            valid_time=ACCESS_SECONDS,
            name=account.name,
            description=account.description or "",
            permissions=permissions_for(account),
        )

    if action == "check_token":
        account = account_from_token(db, required(params, "token"))
        return versioned(name=account.name, permissions=permissions_for(account))

    if action == "refresh_token":
        session = refresh_session(db, required(params, "token"))
        account = session.account
        return versioned(
            token=session.access_token,
            refresh_token=session.refresh_token,
            valid_time=ACCESS_SECONDS,
            name=account.name,
            description=account.description or "",
            permissions=permissions_for(account),
        )

    raise HTTPException(status_code=400, detail="Unsupported action")


def policies_payload(db: Session) -> dict[str, Any]:
    return versioned(policy_list=[serialize_policy(item) for item in db.query(Policy).order_by(Policy.id).all()])


async def handle_policy(db: Session, request: Request) -> Any:
    params = await extract_params(request)
    action = params.get("action", "load")
    account = current_account(db, request)
    permission_map = {
        "load": "PolicyManage:ListAll",
        "add": "PolicyManage:CreatePolicy",
        "update": "PolicyManage:UpdatePolicy",
        "add_permission": "PolicyManage:AddPermission",
        "remove_permission": "PolicyManage:RemovePermission",
        "remove": "PolicyManage:RemovePolicy",
    }
    require_permission(account, permission_map.get(action))

    if action == "load":
        return policies_payload(db)
    if action == "add":
        policy = Policy(name=required(params, "name"), description=optional(params, "description"), permissions_csv="")
        db.add(policy)
        commit(db)
        record_audit(db, account, action="create", module_key="policies", target_type="policy", target_id=policy.id, target_label=policy.name, request=request)
        if compact_requested(params):
            return versioned(new_policy=policy.id, item=serialize_policy(policy))
        return versioned(new_policy=policy.id, policy_list=policies_payload(db)["policy_list"])
    if action == "update":
        policy = query_one(db, Policy, required_int(params, "id"))
        if "name" in params:
            policy.name = required(params, "name")
        if "description" in params:
            policy.description = optional(params, "description")
        commit(db)
        record_audit(db, account, action="update", module_key="policies", target_type="policy", target_id=policy.id, target_label=policy.name, request=request)
        return versioned(item=serialize_policy(policy)) if compact_requested(params) else policies_payload(db)
    if action in {"add_permission", "remove_permission"}:
        policy = query_one(db, Policy, required_int(params, "id"))
        existing = set(split_permissions(policy.permissions_csv))
        incoming = set(split_permissions(required(params, "permissions")))
        if action == "add_permission":
            existing.update(incoming)
        else:
            existing.difference_update(incoming)
        policy.permissions_csv = ",".join(sorted(existing))
        commit(db)
        record_audit(
            db,
            account,
            action="add_permission" if action == "add_permission" else "remove_permission",
            module_key="policies",
            target_type="policy",
            target_id=policy.id,
            target_label=policy.name,
            request=request,
        )
        return versioned(item=serialize_policy(policy)) if compact_requested(params) else policies_payload(db)
    if action == "remove":
        policy = query_one(db, Policy, required_int(params, "id"))
        target_id, target_label = policy.id, policy.name
        for account_item in db.query(Account).all():
            if policy in account_item.policies:
                account_item.policies.remove(policy)
        db.delete(policy)
        commit(db)
        record_audit(db, account, action="delete", module_key="policies", target_type="policy", target_id=target_id, target_label=target_label, request=request)
        return versioned(removed_id=target_id) if compact_requested(params) else policies_payload(db)
    raise HTTPException(status_code=400, detail="Unsupported action")


def accounts_payload(db: Session) -> dict[str, Any]:
    return versioned(account_list=[serialize_account(item) for item in db.query(Account).order_by(Account.id).all()])


async def handle_account(db: Session, request: Request) -> Any:
    params = await extract_params(request)
    action = params.get("action", "load")
    account = current_account(db, request)
    permission_map = {
        "load": "AccountManage:ListAll",
        "add": "AccountManage:CreateAccount",
        "update": "AccountManage:UpdateAccount",
        "add_policy": "AccountManage:AssignPolicy",
        "remove_policy": "AccountManage:RemovePolicy",
        "remove": "AccountManage:RemoveAccount",
    }
    require_permission(account, permission_map.get(action))

    if action == "load":
        return accounts_payload(db)
    if action == "add":
        policy = query_one(db, Policy, required_int(params, "default_policy"))
        new_account = Account(
            name=required(params, "name"),
            account=required(params, "account"),
            password_hash=hash_password(required(params, "password")),
            password_plain=required(params, "password"),
            description=optional(params, "description"),
            enable=truthy(params.get("enable"), True),
        )
        new_account.policies.append(policy)
        db.add(new_account)
        commit(db)
        record_audit(db, account, action="create", module_key="accounts", target_type="account", target_id=new_account.id, target_label=new_account.name, request=request)
        if compact_requested(params):
            return versioned(new_account=new_account.id, item=serialize_account(new_account))
        return versioned(new_account=new_account.id, account_list=accounts_payload(db)["account_list"])
    if action == "update":
        item = query_one(db, Account, required_int(params, "id"))
        for field in ["name", "account", "description"]:
            if field in params:
                setattr(item, field, optional(params, field))
        if "password" in params and params["password"]:
            item.password_plain = str(params["password"])
            item.password_hash = hash_password(str(params["password"]))
        if "enable" in params:
            item.enable = truthy(params.get("enable"))
        commit(db)
        record_audit(db, account, action="update", module_key="accounts", target_type="account", target_id=item.id, target_label=item.name, request=request)
        return versioned(item=serialize_account(item)) if compact_requested(params) else accounts_payload(db)
    if action in {"add_policy", "remove_policy"}:
        item = query_one(db, Account, required_int(params, "id"))
        policy = query_one(db, Policy, required_int(params, "policy"))
        if action == "add_policy" and policy not in item.policies:
            item.policies.append(policy)
        if action == "remove_policy" and policy in item.policies:
            item.policies.remove(policy)
        commit(db)
        record_audit(
            db,
            account,
            action="assign_role" if action == "add_policy" else "remove_role",
            module_key="accounts",
            target_type="account",
            target_id=item.id,
            target_label=f"{item.name} / {policy.name}",
            request=request,
        )
        return versioned(item=serialize_account(item)) if compact_requested(params) else accounts_payload(db)
    if action == "remove":
        item = query_one(db, Account, required_int(params, "id"))
        target_id, target_label = item.id, item.name
        db.delete(item)
        commit(db)
        record_audit(db, account, action="delete", module_key="accounts", target_type="account", target_id=target_id, target_label=target_label, request=request)
        return versioned(removed_id=target_id) if compact_requested(params) else accounts_payload(db)
    raise HTTPException(status_code=400, detail="Unsupported action")


async def handle_simple(service_name: str, db: Session, request: Request) -> Any:
    config = SIMPLE_SERVICES[service_name]
    params = await extract_params(request)
    action = params.get("action", "load")
    account = current_account(db, request)
    require_permission(account, config["permissions"].get(action))

    model = config["model"]
    if action == "load":
        return list_payload(db, model, config["serializer"], config["list_key"])
    if action == "add":
        values = {}
        for field in config["required"]:
            values[field] = required(params, field)
        for field in config["fields"]:
            if field not in values and field in params:
                values[field] = optional(params, field)
        item = model(**values)
        db.add(item)
        commit(db)
        record_audit(db, account, action="create", module_key=SERVICE_MODULE_KEYS[service_name], target_type=model.__name__, target_id=item.id, target_label=getattr(item, "name", ""), request=request)
        if compact_requested(params):
            return versioned(new_id=item.id, item=config["serializer"](item))
        return versioned(new_id=item.id, **{config["list_key"]: list_payload(db, model, config["serializer"], config["list_key"])[config["list_key"]]})
    if action == "update":
        item = query_one(db, model, required_int(params, "id"))
        for field in config["fields"]:
            if field in params:
                setattr(item, field, optional(params, field))
        commit(db)
        record_audit(db, account, action="update", module_key=SERVICE_MODULE_KEYS[service_name], target_type=model.__name__, target_id=item.id, target_label=getattr(item, "name", ""), request=request)
        return versioned(item=config["serializer"](item)) if compact_requested(params) else list_payload(db, model, config["serializer"], config["list_key"])
    if action == "remove":
        item = query_one(db, model, required_int(params, "id"))
        target_id, target_label = item.id, getattr(item, "name", "")
        db.delete(item)
        commit(db)
        record_audit(db, account, action="delete", module_key=SERVICE_MODULE_KEYS[service_name], target_type=model.__name__, target_id=target_id, target_label=target_label, request=request)
        return versioned(removed_id=target_id) if compact_requested(params) else list_payload(db, model, config["serializer"], config["list_key"])
    raise HTTPException(status_code=400, detail="Unsupported action")


def spaces_payload(db: Session) -> dict[str, Any]:
    return versioned(space_list=[serialize_space(item) for item in db.query(Space).order_by(Space.id).all()])


async def handle_space(db: Session, request: Request) -> Any:
    params = await extract_params(request)
    action = params.get("action", "load")
    account = current_account(db, request)
    permission_map = {"load": "SpaceManage:ListAll", "add": "SpaceManage:AddSpace", "update": "SpaceManage:UpdateSpace", "remove": "SpaceManage:RemoveSpace"}
    require_permission(account, permission_map.get(action))

    if action == "load":
        return spaces_payload(db)
    if action == "add":
        type_id = required_int(params, "type")
        floor_id = required_int(params, "floor_id")
        short_code = required(params, "short_code")
        item = Space(
            name=required(params, "name"),
            type=type_id,
            floor_id=floor_id,
            short_code=short_code,
            description=optional(params, "description"),
            rent=truthy(params.get("rent")),
            rent_price_info=optional(params, "rent_price_info"),
            space_code=space_code(db, floor_id, type_id, short_code),
        )
        db.add(item)
        commit(db)
        record_audit(db, account, action="create", module_key="spaces", target_type="space", target_id=item.id, target_label=item.name, request=request)
        if compact_requested(params):
            return versioned(new_id=item.id, item=serialize_space(item))
        return versioned(new_id=item.id, space_list=spaces_payload(db)["space_list"])
    if action == "update":
        item = query_one(db, Space, required_int(params, "id"))
        if "name" in params:
            item.name = required(params, "name")
        if "type" in params:
            item.type = required_int(params, "type")
        if "floor_id" in params:
            item.floor_id = required_int(params, "floor_id")
        if "short_code" in params:
            item.short_code = required(params, "short_code")
        if "description" in params:
            item.description = optional(params, "description")
        if "rent" in params:
            item.rent = truthy(params.get("rent"))
        if "rent_price_info" in params:
            item.rent_price_info = optional(params, "rent_price_info")
        item.space_code = space_code(db, item.floor_id, item.type, item.short_code)
        commit(db)
        record_audit(db, account, action="update", module_key="spaces", target_type="space", target_id=item.id, target_label=item.name, request=request)
        return versioned(item=serialize_space(item)) if compact_requested(params) else spaces_payload(db)
    if action == "remove":
        item = query_one(db, Space, required_int(params, "id"))
        target_id, target_label = item.id, item.name
        db.delete(item)
        commit(db)
        record_audit(db, account, action="delete", module_key="spaces", target_type="space", target_id=target_id, target_label=target_label, request=request)
        return versioned(removed_id=target_id) if compact_requested(params) else spaces_payload(db)
    raise HTTPException(status_code=400, detail="Unsupported action")


def devices_payload(db: Session) -> dict[str, Any]:
    return versioned(device_list=[serialize_device(item) for item in db.query(Device).order_by(Device.id).all()])


async def handle_device(db: Session, request: Request) -> Any:
    params = await extract_params(request)
    action = params.get("action", "load")
    account = current_account(db, request)
    permission_map = {"load": "DeviceManage:ListAll", "add": "DeviceManage:AddDevice", "update": "DeviceManage:UpdateDevice", "remove": "DeviceManage:RemoveDevice"}
    require_permission(account, permission_map.get(action))

    if action == "load":
        return devices_payload(db)
    if action == "add":
        space_id = required_int(params, "space_id")
        category_id = required_int(params, "system_category_id")
        type_id = required_int(params, "device_type")
        serial_number = required(params, "serial_number").strip()
        floor_id, short_code, full_code = device_codes(db, space_id, category_id, type_id, serial_number)
        item = Device(
            floor_id=floor_id,
            space_id=space_id,
            serial_number=serial_number,
            short_code=short_code,
            device_code=full_code,
            system_category_id=category_id,
            device_type=type_id,
            device_name=required(params, "name"),
            description=optional(params, "description"),
            status=required(params, "status"),
        )
        db.add(item)
        try:
            db.flush()
        except IntegrityError as exc:
            db.rollback()
            raise HTTPException(status_code=409, detail="Duplicated or invalid device serial number") from exc
        state = monitoring_state_for(db, item, create=True)
        if "monitoring_enabled" in params or "heartbeat_timeout_minutes" in params:
            require_permission(account, "DeviceManage:ConfigureMonitoring")
        state.monitoring_enabled = truthy(params.get("monitoring_enabled"))
        state.heartbeat_timeout_minutes = max(5, min(1440, int(params.get("heartbeat_timeout_minutes") or 15)))
        state.status_code = status_code(item.status)
        state.alarm_code = default_alarm_code(item.status)
        state.catalog_updated_at = utcnow()
        commit(db)
        record_audit(db, account, action="create", module_key="devices", target_type="device", target_id=item.id, target_label=item.device_name, request=request)
        if compact_requested(params):
            return versioned(new_id=item.id, item=serialize_device(item))
        return versioned(new_id=item.id, device_list=devices_payload(db)["device_list"])
    if action == "update":
        item = query_one(db, Device, required_int(params, "id"))
        if "name" in params:
            item.device_name = required(params, "name")
        if "serial_number" in params:
            item.serial_number = required(params, "serial_number").strip()
        if "device_type" in params:
            item.device_type = required_int(params, "device_type")
        if "system_category_id" in params:
            item.system_category_id = required_int(params, "system_category_id")
        if "space_id" in params:
            item.space_id = required_int(params, "space_id")
        old_status = item.status
        if "status" in params:
            incoming_status = required(params, "status")
            item.status = status_label(incoming_status) if incoming_status in {"normal", "warning", "fault", "offline", "maintenance"} else incoming_status
        if "description" in params:
            item.description = optional(params, "description")
        item.floor_id, item.short_code, item.device_code = device_codes(db, item.space_id, item.system_category_id, item.device_type, item.serial_number)
        state = monitoring_state_for(db, item, create=True)
        if "monitoring_enabled" in params or "heartbeat_timeout_minutes" in params:
            require_permission(account, "DeviceManage:ConfigureMonitoring")
        if "monitoring_enabled" in params:
            state.monitoring_enabled = truthy(params.get("monitoring_enabled"))
        if "heartbeat_timeout_minutes" in params:
            state.heartbeat_timeout_minutes = max(5, min(1440, int(params.get("heartbeat_timeout_minutes") or 15)))
        state.catalog_updated_at = utcnow()
        if "status" in params:
            state.status_code = status_code(item.status)
            state.alarm_code = default_alarm_code(item.status)
            state.status_source = "manual"
            state.status_observed_at = utcnow()
            if item.status != old_status:
                db.add(DeviceStatusEvent(device_id=item.id, status_code=state.status_code, alarm_code=state.alarm_code, message="", source="manual", observed_at=state.status_observed_at))
        commit(db)
        record_audit(db, account, action="update", module_key="devices", target_type="device", target_id=item.id, target_label=item.device_name, request=request)
        return versioned(item=serialize_device(item)) if compact_requested(params) else devices_payload(db)
    if action == "remove":
        item = query_one(db, Device, required_int(params, "id"))
        target_id, target_label = item.id, item.device_name
        db.delete(item)
        commit(db)
        record_audit(db, account, action="delete", module_key="devices", target_type="device", target_id=target_id, target_label=target_label, request=request)
        return versioned(removed_id=target_id) if compact_requested(params) else devices_payload(db)
    raise HTTPException(status_code=400, detail="Unsupported action")


def serialize_tag(tag: DocumentTag) -> dict[str, Any]:
    return {"id": tag.id, "name": tag.name}


def serialize_document(document: ManagedDocument) -> dict[str, Any]:
    return {
        "id": document.id,
        "title": document.title,
        "description": document.description or "",
        "file_path": document.file_path,
        "upload_time": document.upload_time,
        "user": document.user,
        "tag": document.tag or 0,
    }


def document_payload(db: Session, config: dict[str, Any]) -> dict[str, Any]:
    service_key = config["key"]
    return versioned(
        tags=[serialize_tag(item) for item in db.query(DocumentTag).filter(DocumentTag.service_key == service_key).order_by(DocumentTag.id).all()],
        **{
            config["list_key"]: [
                serialize_document(item)
                for item in db.query(ManagedDocument).filter(ManagedDocument.service_key == service_key).order_by(ManagedDocument.id.desc()).all()
            ]
        },
    )


def clean_filename(filename: str) -> str:
    name = Path(filename or "upload.bin").name
    return re.sub(r"[^0-9A-Za-z._\-\u4e00-\u9fff]+", "_", name) or "upload.bin"


async def save_upload(service_key: str, document_id: int, upload: Any) -> str:
    target_dir = STORAGE_DIR / service_key / str(document_id)
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / clean_filename(getattr(upload, "filename", "upload.bin"))
    content = await upload.read()
    target.write_bytes(content)
    return target.relative_to(BACKEND_ROOT).as_posix()


async def document_params(request: Request) -> tuple[dict[str, Any], Any | None]:
    content_type = request.headers.get("content-type", "")
    if "multipart/form-data" not in content_type:
        return await extract_params(request), None
    form = await request.form()
    raw_param = form.get("param")
    params = json.loads(raw_param) if raw_param else {}
    for key, value in request.query_params.items():
        params.setdefault(key, value)
    return params, form.get("file")


async def handle_document(service_name: str, db: Session, request: Request) -> Any:
    config = DOCUMENT_SERVICES[service_name]
    params, upload = await document_params(request)
    action = params.get("action", "load")
    account = current_account(db, request)
    permission_map = {
        "load": config["list_permission"],
        "add_tag": config["tag_create_permission"],
        "update_tag": config["tag_update_permission"],
        "remove_tag": config["tag_remove_permission"],
        "add": config["add_permission"],
        "update": config["update_permission"],
        "remove": config["remove_permission"],
        "get_file": config["download_permission"],
    }
    require_permission(account, permission_map.get(action))
    service_key = config["key"]

    if action == "load":
        return document_payload(db, config)
    if action == "add_tag":
        tag = DocumentTag(service_key=service_key, name=required(params, "name"))
        db.add(tag)
        commit(db)
        record_audit(db, account, action="create_tag", module_key=service_key, target_type="tag", target_id=tag.id, target_label=tag.name, request=request)
        if compact_requested(params):
            return versioned(new_id=tag.id, item=serialize_tag(tag))
        return versioned(new_id=tag.id, **{k: v for k, v in document_payload(db, config).items() if k != "version"})
    if action == "update_tag":
        tag = db.query(DocumentTag).filter(DocumentTag.service_key == service_key, DocumentTag.id == required_int(params, "id")).first()
        if not tag:
            raise HTTPException(status_code=404, detail="Tag not found")
        tag.name = required(params, "name")
        commit(db)
        record_audit(db, account, action="update_tag", module_key=service_key, target_type="tag", target_id=tag.id, target_label=tag.name, request=request)
        return versioned(item=serialize_tag(tag)) if compact_requested(params) else document_payload(db, config)
    if action == "remove_tag":
        tag_id = required_int(params, "id")
        tag = db.query(DocumentTag).filter(DocumentTag.service_key == service_key, DocumentTag.id == tag_id).first()
        if not tag:
            raise HTTPException(status_code=404, detail="Tag not found")
        target_label = tag.name
        for item in db.query(ManagedDocument).filter(ManagedDocument.service_key == service_key, ManagedDocument.tag == tag_id).all():
            item.tag = 0
        db.delete(tag)
        commit(db)
        record_audit(db, account, action="delete_tag", module_key=service_key, target_type="tag", target_id=tag_id, target_label=target_label, request=request)
        return versioned(removed_id=tag_id) if compact_requested(params) else document_payload(db, config)
    if action == "add":
        if not upload or not getattr(upload, "filename", ""):
            raise HTTPException(status_code=400, detail="Missing file upload")
        item = ManagedDocument(
            service_key=service_key,
            title=required(params, "title"),
            description=optional(params, "description"),
            file_path="",
            upload_time=int(time.time()),
            user=account.name,
            tag=int(params.get("tag") or 0),
        )
        db.add(item)
        db.flush()
        item.file_path = await save_upload(service_key, item.id, upload)
        commit(db)
        record_audit(db, account, action="create", module_key=service_key, target_type="document", target_id=item.id, target_label=item.title, request=request)
        if compact_requested(params):
            return versioned(new_id=item.id, item=serialize_document(item))
        return versioned(new_id=item.id, **{k: v for k, v in document_payload(db, config).items() if k != "version"})
    if action == "update":
        item = db.query(ManagedDocument).filter(ManagedDocument.service_key == service_key, ManagedDocument.id == required_int(params, "id")).first()
        if not item:
            raise HTTPException(status_code=404, detail="Document not found")
        if "title" in params:
            item.title = required(params, "title")
        if "description" in params:
            item.description = optional(params, "description")
        if "tag" in params:
            item.tag = int(params.get("tag") or 0)
        if upload and getattr(upload, "filename", ""):
            item.file_path = await save_upload(service_key, item.id, upload)
            item.upload_time = int(time.time())
        item.user = account.name
        commit(db)
        record_audit(db, account, action="update", module_key=service_key, target_type="document", target_id=item.id, target_label=item.title, request=request)
        return versioned(item=serialize_document(item)) if compact_requested(params) else document_payload(db, config)
    if action == "remove":
        item = db.query(ManagedDocument).filter(ManagedDocument.service_key == service_key, ManagedDocument.id == required_int(params, "id")).first()
        if not item:
            raise HTTPException(status_code=404, detail="Document not found")
        target_id, target_label = item.id, item.title
        db.delete(item)
        commit(db)
        record_audit(db, account, action="delete", module_key=service_key, target_type="document", target_id=target_id, target_label=target_label, request=request)
        return versioned(removed_id=target_id) if compact_requested(params) else document_payload(db, config)
    if action == "get_file":
        relative = required(params, "file_path")
        target = (BACKEND_ROOT / relative).resolve()
        if not str(target).startswith(str(STORAGE_DIR.resolve())) or not target.exists():
            raise HTTPException(status_code=404, detail="File not found")
        document = db.query(ManagedDocument).filter(ManagedDocument.service_key == service_key, ManagedDocument.file_path == relative).first()
        record_audit(
            db,
            account,
            action="preview" if params.get("audit_action") == "preview" else "download",
            module_key=service_key,
            target_type="document",
            target_id=document.id if document else "",
            target_label=document.title if document else target.name,
            request=request,
        )
        return FileResponse(target, filename=target.name)

    raise HTTPException(status_code=400, detail="Unsupported action")


@router.api_route("/{service_name}.cgi", methods=["GET", "POST"])
async def cgi_dispatch(service_name: str, request: Request, db: Session = Depends(get_db)):
    if service_name == "LoginManageService":
        return await handle_login(db, request)
    if service_name == "PolicyManageService":
        return await handle_policy(db, request)
    if service_name == "AccountManageService":
        return await handle_account(db, request)
    if service_name in SIMPLE_SERVICES:
        return await handle_simple(service_name, db, request)
    if service_name == "SpaceManageService":
        return await handle_space(db, request)
    if service_name == "DeviceManageService":
        return await handle_device(db, request)
    if service_name in DOCUMENT_SERVICES:
        return await handle_document(service_name, db, request)
    raise HTTPException(status_code=404, detail="Unknown service")
