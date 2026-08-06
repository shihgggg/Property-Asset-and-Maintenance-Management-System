from __future__ import annotations

import json
import unittest
from datetime import datetime, timedelta, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models import Account, Device, ManagedDocument, ModuleRecord, Policy
from app.routes_dashboard import build_dashboard


TAIPEI = timezone(timedelta(hours=8), name="Asia/Taipei")


class DashboardTestCase(unittest.TestCase):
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

    def account_with(self, *permissions: str) -> Account:
        policy = Policy(
            name=f"role-{self.db.query(Policy).count() + 1}",
            description="",
            permissions_csv=",".join(permissions),
        )
        account = Account(
            name="Test User",
            account=f"user-{self.db.query(Account).count() + 1}",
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

    def record(self, module_key: str, data: dict, record_id: int | None = None) -> ModuleRecord:
        record = ModuleRecord(
            id=record_id,
            module_key=module_key,
            data_json=json.dumps(data),
            user="Operator",
            created_at=datetime(2026, 8, 1, 2, 0),
            updated_at=datetime(2026, 8, 2, 3, 0),
        )
        self.db.add(record)
        self.db.commit()
        return record

    def test_operational_counts_and_attention(self) -> None:
        account = self.account_with(
            "MaintenanceRegulationManage:ListAll",
            "MaintenanceRegulationManage:AddRegulation",
            "ModuleRecords:ListAll",
            "ModuleRecords:Create",
            "DeviceManage:ListAll",
            "AssetRegulationManage:ListAll",
            "AssetRegulationManage:AddAssetRegulation",
        )
        self.record(
            "maintenance_requests",
            {"request_no": "MR-001", "status": "new", "urgency": "immediate", "due_at": "2026-08-02T12:00"},
        )
        self.record(
            "maintenance_requests",
            {"request_no": "MR-002", "status": "completed", "urgency": "general", "due_at": "2026-08-01T12:00"},
        )
        self.record(
            "personnel_licenses",
            {"certificate_name": "Fire License", "holder_name": "Lin", "valid_until": "2026-08-20"},
        )
        self.record(
            "equipment_rentals",
            {"device_name": "Projector", "applicant": "Chen", "due_time": "2026-08-01T09:00", "return_time": ""},
        )
        self.record("work_records", {"subject": "Daily inspection", "recorder": "Operator"})
        self.db.add(
            Device(
                floor_id=1,
                space_id=1,
                serial_number="1",
                short_code="DEV",
                device_code="DEV-1",
                system_category_id=1,
                device_type=1,
                device_name="Sensor",
                description="",
                status="维修中",
            )
        )
        now = datetime(2026, 8, 3, 12, 0, tzinfo=TAIPEI)
        self.db.add(
            ManagedDocument(
                service_key="asset_regulation",
                title="Asset Policy",
                description="",
                file_path="storage/asset_regulation/policy.pdf",
                upload_time=int(now.timestamp()),
                user="Operator",
                tag=0,
            )
        )
        self.db.commit()

        result = build_dashboard(self.db, account, now=now)

        self.assertEqual(result["summary"]["pending_repairs"], 1)
        self.assertEqual(result["summary"]["overdue_items"], 2)
        self.assertEqual(result["summary"]["abnormal_devices"], 1)
        self.assertEqual(result["summary"]["new_documents_this_month"], 1)
        self.assertEqual(result["repair_status"]["new"], 1)
        self.assertEqual(result["repair_status"]["completed"], 1)
        self.assertEqual(
            {item["kind"] for item in result["attention_items"]},
            {"repair_overdue", "license_expiring", "equipment_rental_overdue", "device_alert"},
        )
        self.assertIn("asset_documents", result["available_sections"])
        self.assertTrue(any(item["kind"] == "work_record" for item in result["recent_activity"]))

    def test_repair_only_role_does_not_receive_other_sections(self) -> None:
        account = self.account_with("MaintenanceRegulationManage:ListAll")
        self.record("maintenance_requests", {"status": "new", "urgency": "general"})
        self.record("personnel_licenses", {"valid_until": "2026-08-01"})

        result = build_dashboard(self.db, account, now=datetime(2026, 8, 3, tzinfo=TAIPEI))

        self.assertEqual(result["summary"]["pending_repairs"], 1)
        self.assertIsNone(result["summary"]["abnormal_devices"])
        self.assertIsNone(result["summary"]["new_documents_this_month"])
        self.assertEqual(set(result["available_sections"]), {"repairs"})
        self.assertFalse(any(item["kind"].startswith("license") for item in result["attention_items"]))

    def test_device_viewer_gets_only_device_metric(self) -> None:
        account = self.account_with("DeviceManage:ListAll")
        result = build_dashboard(self.db, account, now=datetime(2026, 8, 3, tzinfo=TAIPEI))

        self.assertEqual(result["summary"]["abnormal_devices"], 0)
        self.assertIsNone(result["summary"]["pending_repairs"])
        self.assertIsNone(result["summary"]["overdue_items"])
        self.assertEqual(set(result["available_sections"]), {"devices"})


if __name__ == "__main__":
    unittest.main()
