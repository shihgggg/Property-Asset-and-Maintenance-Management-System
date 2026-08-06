from __future__ import annotations

import unittest

from fastapi import Request
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.audit import record_audit
from app.database import Base
from app.models import Account, AuditLog, Policy
from app.routes_audit import list_audit_logs
from app.security import create_session
from app.seed import ensure_role_templates


class AuditLogTestCase(unittest.TestCase):
    def setUp(self) -> None:
        engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(engine)
        self.db = sessionmaker(bind=engine)()

    def tearDown(self) -> None:
        self.db.close()

    def account_with(self, permissions: str, role_name: str = "Audit Viewer") -> Account:
        policy = Policy(name=role_name, description="", permissions_csv=permissions)
        account = Account(
            name="Test Operator",
            account="operator",
            password_hash="x",
            password_plain="x",
            description="",
            enable=True,
        )
        account.policies.append(policy)
        self.db.add(account)
        self.db.commit()
        self.db.refresh(account)
        return account

    def test_records_actor_action_target_and_ip(self) -> None:
        account = self.account_with("AuditLogManage:ListAll")
        request = Request(
            {
                "type": "http",
                "method": "POST",
                "path": "/api/module-records/work_records",
                "headers": [(b"x-forwarded-for", b"203.0.113.8, 127.0.0.1")],
                "client": ("127.0.0.1", 1234),
            }
        )

        record_audit(
            self.db,
            account,
            action="create",
            module_key="work_records",
            target_type="module_record",
            target_id=42,
            target_label="Inspection",
            request=request,
        )

        entry = self.db.query(AuditLog).one()
        self.assertEqual(entry.actor_account, "operator")
        self.assertEqual(entry.actor_name, "Test Operator")
        self.assertEqual(entry.action, "create")
        self.assertEqual(entry.target_id, "42")
        self.assertEqual(entry.target_label, "Inspection")
        self.assertEqual(entry.ip_address, "203.0.113.8")

    def test_permission_aware_list_returns_newest_first(self) -> None:
        account = self.account_with("AuditLogManage:ListAll")
        record_audit(self.db, account, action="create", module_key="floors", target_id=1)
        record_audit(self.db, account, action="update", module_key="floors", target_id=1)
        session = create_session(self.db, account)

        payload = list_audit_logs(authorization=f"Bearer {session.access_token}", db=self.db)

        self.assertEqual([item["action"] for item in payload["audit_logs"]], ["update", "create"])
        self.assertTrue(payload["audit_logs"][0]["created_at"].endswith("+00:00"))

    def test_seed_adds_audit_permission_without_removing_existing_permissions(self) -> None:
        self.db.add(Policy(name="系统管理员", description="", permissions_csv="PolicyManage:ListAll"))
        self.db.commit()

        ensure_role_templates(self.db)

        role = self.db.query(Policy).filter(Policy.name == "系统管理员").one()
        permissions = set(role.permissions_csv.split(","))
        self.assertIn("PolicyManage:ListAll", permissions)
        self.assertIn("AuditLogManage:ListAll", permissions)

    def test_seed_adds_integration_permissions_to_traditional_management_roles(self) -> None:
        for name in ["系統管理員", "物業主管"]:
            self.db.add(Policy(name=name, description="", permissions_csv="custom:keep"))
        self.db.commit()

        ensure_role_templates(self.db)

        for name in ["系統管理員", "物業主管"]:
            role = self.db.query(Policy).filter(Policy.name == name).one()
            permissions = set(role.permissions_csv.split(","))
            self.assertIn("IntegrationManage:ListAll", permissions)
            self.assertIn("IntegrationManage:RotateKey", permissions)
            self.assertIn("DeviceManage:ConfigureMonitoring", permissions)
            self.assertIn("custom:keep", permissions)


if __name__ == "__main__":
    unittest.main()
