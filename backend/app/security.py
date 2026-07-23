from __future__ import annotations

import hashlib
import secrets
from datetime import datetime, timedelta

from fastapi import Header, HTTPException, Request
from sqlalchemy.orm import Session

from .models import Account, TokenSession


ACCESS_SECONDS = 3600
REFRESH_SECONDS = 86400
PASSWORD_SALT = "teamwork-space-system"


def hash_password(password: str) -> str:
    raw = f"{PASSWORD_SALT}:{password}".encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def verify_password(password: str, password_hash: str) -> bool:
    return secrets.compare_digest(hash_password(password), password_hash)


def permissions_for(account: Account) -> list[str]:
    permissions: set[str] = set()
    for policy in account.policies:
        for item in policy.permissions_csv.split(","):
            value = item.strip()
            if value:
                permissions.add(value)
    return sorted(permissions)


def create_session(db: Session, account: Account) -> TokenSession:
    session = TokenSession(
        account_id=account.id,
        access_token=secrets.token_urlsafe(32),
        refresh_token=secrets.token_urlsafe(32),
        expires_at=datetime.utcnow() + timedelta(seconds=ACCESS_SECONDS),
        refresh_expires_at=datetime.utcnow() + timedelta(seconds=REFRESH_SECONDS),
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def account_from_token(db: Session, token: str) -> Account:
    session = db.query(TokenSession).filter(TokenSession.access_token == token).first()
    if not session or session.expires_at < datetime.utcnow():
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    if not session.account or not session.account.enable:
        raise HTTPException(status_code=403, detail="Account disabled")
    return session.account


def refresh_session(db: Session, refresh_token: str) -> TokenSession:
    current = db.query(TokenSession).filter(TokenSession.refresh_token == refresh_token).first()
    if not current or current.refresh_expires_at < datetime.utcnow():
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    account = current.account
    db.delete(current)
    db.commit()
    return create_session(db, account)


def bearer_token(authorization: str | None) -> str:
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing Authorization header")
    prefix = "Bearer "
    if not authorization.startswith(prefix):
        raise HTTPException(status_code=401, detail="Authorization must be Bearer token")
    return authorization[len(prefix):].strip()


def require_account(db: Session, authorization: str | None = Header(default=None)) -> Account:
    return account_from_token(db, bearer_token(authorization))


def require_permission(account: Account, permission: str | None) -> None:
    if not permission:
        return
    if permission not in permissions_for(account):
        raise HTTPException(status_code=403, detail=f"Missing permission: {permission}")


async def extract_params(request: Request) -> dict[str, str]:
    params = dict(request.query_params)
    if request.method.upper() == "POST":
        content_type = request.headers.get("content-type", "")
        if "multipart/form-data" not in content_type:
            form = await request.form()
            for key, value in form.multi_items():
                params[key] = str(value)
    return params


def truthy(value: object, default: bool = False) -> bool:
    if value is None or value == "":
        return default
    return str(value).lower() in {"1", "true", "yes", "y", "on"}

