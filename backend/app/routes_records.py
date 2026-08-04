from __future__ import annotations

import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from .audit import record_audit
from .catalog import RECORD_MODULES
from .database import BACKEND_ROOT, STORAGE_DIR, get_db
from .models import ModuleRecord
from .security import bearer_token, account_from_token, permissions_for, require_permission


router = APIRouter(prefix="/api/module-records", tags=["module-records"])

DEFAULT_PERMISSIONS = {
    "list": "ModuleRecords:ListAll",
    "create": "ModuleRecords:Create",
    "update": "ModuleRecords:Update",
    "delete": "ModuleRecords:Remove",
    "download": "ModuleRecords:Download",
}


def current_account(db: Session, authorization: str | None):
    return account_from_token(db, bearer_token(authorization))


def clean_filename(filename: str) -> str:
    name = Path(filename or "upload.bin").name
    return re.sub(r"[^0-9A-Za-z._\-\u4e00-\u9fff]+", "_", name) or "upload.bin"


async def save_upload(module_key: str, record_id: int, upload: Any) -> str:
    target_dir = STORAGE_DIR / "records" / module_key / str(record_id)
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / clean_filename(getattr(upload, "filename", "upload.bin"))
    target.write_bytes(await upload.read())
    return target.relative_to(BACKEND_ROOT).as_posix()


def serialize(record: ModuleRecord) -> dict[str, Any]:
    return {
        "id": record.id,
        "module_key": record.module_key,
        "data": json.loads(record.data_json or "{}"),
        "file_path": record.file_path or "",
        "user": record.user or "",
        "created_at": record.created_at.isoformat(),
        "updated_at": record.updated_at.isoformat(),
    }


def record_label(data: dict[str, Any], record_id: int) -> str:
    for key in ["request_no", "title", "subject", "device_name", "space_name", "certificate_name", "holder_name"]:
        if data.get(key):
            return str(data[key])
    return f"#{record_id}"


async def read_payload(request: Request) -> tuple[dict[str, Any], Any | None]:
    content_type = request.headers.get("content-type", "")
    if "multipart/form-data" in content_type:
        form = await request.form()
        raw = form.get("param") or "{}"
        return json.loads(raw), form.get("file")
    return await request.json(), None


def ensure_module(module_key: str) -> dict[str, Any]:
    config = RECORD_MODULES.get(module_key)
    if not config:
        raise HTTPException(status_code=404, detail="Unknown module")
    return config


def permission_candidates(config: dict[str, Any], action: str) -> list[str]:
    custom = config.get("permissions", {}).get(action)
    default = DEFAULT_PERMISSIONS[action]
    return [permission for permission in [custom, default] if permission]


def has_record_permission(account: Any, config: dict[str, Any], action: str) -> bool:
    account_permissions = set(permissions_for(account))
    return any(permission in account_permissions for permission in permission_candidates(config, action))


def require_record_permission(account: Any, config: dict[str, Any], action: str) -> None:
    if not has_record_permission(account, config, action):
        require_permission(account, permission_candidates(config, action)[0])


@router.get("/schemas")
def schemas(authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    account = current_account(db, authorization)
    visible_modules = {
        key: config
        for key, config in RECORD_MODULES.items()
        if has_record_permission(account, config, "list")
    }
    if not visible_modules:
        require_permission(account, "ModuleRecords:ListAll")
    return {"modules": visible_modules}


@router.get("/{module_key}")
def list_records(module_key: str, authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    config = ensure_module(module_key)
    account = current_account(db, authorization)
    require_record_permission(account, config, "list")
    records = db.query(ModuleRecord).filter(ModuleRecord.module_key == module_key).order_by(ModuleRecord.id.desc()).all()
    return {"records": [serialize(record) for record in records]}


@router.post("/{module_key}")
async def create_record(module_key: str, request: Request, authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    config = ensure_module(module_key)
    account = current_account(db, authorization)
    require_record_permission(account, config, "create")
    data, upload = await read_payload(request)
    record = ModuleRecord(module_key=module_key, data_json=json.dumps(data, ensure_ascii=False), user=account.name)
    db.add(record)
    db.flush()
    if upload and getattr(upload, "filename", ""):
        record.file_path = await save_upload(module_key, record.id, upload)
    db.commit()
    db.refresh(record)
    record_audit(db, account, action="create", module_key=module_key, target_type="module_record", target_id=record.id, target_label=record_label(data, record.id), request=request)
    return serialize(record)


@router.put("/{module_key}/{record_id}")
async def update_record(module_key: str, record_id: int, request: Request, authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    config = ensure_module(module_key)
    account = current_account(db, authorization)
    require_record_permission(account, config, "update")
    record = db.query(ModuleRecord).filter(ModuleRecord.module_key == module_key, ModuleRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    data, upload = await read_payload(request)
    record.data_json = json.dumps(data, ensure_ascii=False)
    record.user = account.name
    record.updated_at = datetime.utcnow()
    if upload and getattr(upload, "filename", ""):
        record.file_path = await save_upload(module_key, record.id, upload)
    db.commit()
    db.refresh(record)
    record_audit(db, account, action="update", module_key=module_key, target_type="module_record", target_id=record.id, target_label=record_label(data, record.id), request=request)
    return serialize(record)


@router.delete("/{module_key}/{record_id}")
def delete_record(module_key: str, record_id: int, request: Request, authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    config = ensure_module(module_key)
    account = current_account(db, authorization)
    require_record_permission(account, config, "delete")
    record = db.query(ModuleRecord).filter(ModuleRecord.module_key == module_key, ModuleRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    data = json.loads(record.data_json or "{}")
    target_label = record_label(data, record.id)
    db.delete(record)
    db.commit()
    record_audit(db, account, action="delete", module_key=module_key, target_type="module_record", target_id=record_id, target_label=target_label, request=request)
    return {"ok": True}


@router.get("/{module_key}/{record_id}/file")
def download_record_file(module_key: str, record_id: int, request: Request, authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    config = ensure_module(module_key)
    account = current_account(db, authorization)
    require_record_permission(account, config, "download")
    record = db.query(ModuleRecord).filter(ModuleRecord.module_key == module_key, ModuleRecord.id == record_id).first()
    if not record or not record.file_path:
        raise HTTPException(status_code=404, detail="File not found")
    target = (BACKEND_ROOT / record.file_path).resolve()
    if not str(target).startswith(str(STORAGE_DIR.resolve())) or not target.exists():
        raise HTTPException(status_code=404, detail="File not found")
    data = json.loads(record.data_json or "{}")
    record_audit(
        db,
        account,
        action="preview" if request.query_params.get("audit_action") == "preview" else "download",
        module_key=module_key,
        target_type="module_record",
        target_id=record.id,
        target_label=record_label(data, record.id),
        request=request,
    )
    return FileResponse(target, filename=target.name)
