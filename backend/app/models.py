from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Table, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from .database import Base


account_policy = Table(
    "account_policy",
    Base.metadata,
    Column("account_id", ForeignKey("accounts.id", ondelete="CASCADE"), primary_key=True),
    Column("policy_id", ForeignKey("policies.id", ondelete="CASCADE"), primary_key=True),
)


class Policy(Base):
    __tablename__ = "policies"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    description = Column(Text, nullable=False, default="")
    permissions_csv = Column(Text, nullable=False, default="")

    accounts = relationship("Account", secondary=account_policy, back_populates="policies")


class Account(Base):
    __tablename__ = "accounts"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    account = Column(String(255), nullable=False, unique=True)
    password_hash = Column(String(255), nullable=False)
    password_plain = Column(String(255), nullable=False)
    description = Column(Text, nullable=False, default="")
    enable = Column(Boolean, nullable=False, default=True)

    policies = relationship("Policy", secondary=account_policy, back_populates="accounts")


class TokenSession(Base):
    __tablename__ = "token_sessions"
    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id", ondelete="CASCADE"), nullable=False)
    access_token = Column(String(255), nullable=False, unique=True)
    refresh_token = Column(String(255), nullable=False, unique=True)
    expires_at = Column(DateTime, nullable=False)
    refresh_expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    account = relationship("Account")


class Floor(Base):
    __tablename__ = "floors"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    short_code = Column(String(64), nullable=False, unique=True)
    description = Column(Text, nullable=False, default="")


class SpaceType(Base):
    __tablename__ = "space_types"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    short_code = Column(String(64), nullable=False, unique=True)


class Space(Base):
    __tablename__ = "spaces"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    type = Column(Integer, ForeignKey("space_types.id"), nullable=False)
    floor_id = Column(Integer, ForeignKey("floors.id"), nullable=False)
    short_code = Column(String(64), nullable=False)
    description = Column(Text, nullable=False, default="")
    rent = Column(Boolean, nullable=False, default=False)
    rent_price_info = Column(Text, nullable=False, default="")
    space_code = Column(String(128), nullable=False, unique=True)

    __table_args__ = (UniqueConstraint("floor_id", "type", "short_code", name="uq_space_scope"),)

    floor = relationship("Floor")
    space_type = relationship("SpaceType")


class SystemCategory(Base):
    __tablename__ = "system_categories"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    short_code = Column(String(64), nullable=False, unique=True)
    description = Column(Text, nullable=False, default="")


class DeviceType(Base):
    __tablename__ = "device_types"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    short_code = Column(String(64), nullable=False, unique=True)
    description = Column(Text, nullable=False, default="")


class Device(Base):
    __tablename__ = "devices"
    id = Column(Integer, primary_key=True, index=True)
    floor_id = Column(Integer, ForeignKey("floors.id"), nullable=False)
    space_id = Column(Integer, ForeignKey("spaces.id"), nullable=False)
    serial_number = Column(String(128), nullable=False)
    short_code = Column(String(128), nullable=False)
    device_code = Column(String(255), nullable=False, unique=True)
    system_category_id = Column(Integer, ForeignKey("system_categories.id"), nullable=False)
    device_type = Column(Integer, ForeignKey("device_types.id"), nullable=False)
    device_name = Column(String(255), nullable=False)
    description = Column(Text, nullable=False, default="")
    status = Column(String(128), nullable=False)

    __table_args__ = (UniqueConstraint("space_id", "serial_number", "device_type", name="uq_device_scope"),)

    floor = relationship("Floor")
    space = relationship("Space")
    system_category = relationship("SystemCategory")
    device_type_rel = relationship("DeviceType")


class DocumentTag(Base):
    __tablename__ = "document_tags"
    id = Column(Integer, primary_key=True, index=True)
    service_key = Column(String(64), nullable=False, index=True)
    name = Column(String(255), nullable=False)

    __table_args__ = (UniqueConstraint("service_key", "name", name="uq_document_tag"),)


class ManagedDocument(Base):
    __tablename__ = "managed_documents"
    id = Column(Integer, primary_key=True, index=True)
    service_key = Column(String(64), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False, default="")
    file_path = Column(String(500), nullable=False)
    upload_time = Column(Integer, nullable=False)
    user = Column(String(255), nullable=False)
    tag = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class ModuleRecord(Base):
    __tablename__ = "module_records"
    id = Column(Integer, primary_key=True, index=True)
    module_key = Column(String(80), nullable=False, index=True)
    data_json = Column(Text, nullable=False, default="{}")
    file_path = Column(String(500), nullable=False, default="")
    user = Column(String(255), nullable=False, default="")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    actor_account = Column(String(255), nullable=False, default="", index=True)
    actor_name = Column(String(255), nullable=False, default="")
    action = Column(String(64), nullable=False, index=True)
    module_key = Column(String(80), nullable=False, index=True)
    target_type = Column(String(80), nullable=False, default="")
    target_id = Column(String(80), nullable=False, default="")
    target_label = Column(String(255), nullable=False, default="")
    ip_address = Column(String(64), nullable=False, default="")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
