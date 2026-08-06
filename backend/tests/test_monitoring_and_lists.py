from __future__ import annotations

import json
import time
import unittest
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, Request
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.device_monitoring import generate_integration_key, monitoring_payload, require_integration_credential
from app.models import (
    Account,
    AuditLog,
    Device,
    DeviceMonitoringState,
    DeviceStatusEvent,
    DeviceType,
    Floor,
    IntegrationCredential,
    ModuleRecord,
    Policy,
    Space,
    SpaceType,
    SystemCategory,
)
from app.routes_audit import list_audit_logs
from app.routes_import import ImportPayload, import_list_data
from app.routes_integration import DeviceStatusInput, rotate_integration_key, update_integration_device_status
from app.routes_lists import TAIPEI, list_data, repair_summary
from app.security import create_session


def make_request(method: str, path: str, authorization: str = "") -> Request:
    headers = []
    if authorization:
        headers.append((b"authorization", authorization.encode("utf-8")))
    return Request(
        {
            "type": "http",
            "method": method,
            "path": path,
            "query_string": b"",
            "headers": headers,
            "client": ("203.0.113.15", 1234),
            "server": ("testserver", 80),
            "scheme": "http",
        }
    )


class MonitoringAndLargeListsTestCase(unittest.TestCase):
    def setUp(self) -> None:
        engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(engine)
        self.db = sessionmaker(bind=engine)()
        policy = Policy(
            name="Admin",
            description="",
            permissions_csv=",".join(
                [
                    "AuditLogManage:ListAll",
                    "ModuleRecords:ListAll",
                    "ModuleRecords:Create",
                    "ModuleRecords:Update",
                    "FloorManage:ListAll",
                    "FloorManage:AddFloor",
                    "FloorManage:UpdateFloor",
                    "DeviceManage:ListAll",
                    "DeviceManage:ConfigureMonitoring",
                    "IntegrationManage:ListAll",
                    "IntegrationManage:RotateKey",
                ]
            ),
        )
        self.account = Account(
            name="Administrator",
            account="admin",
            password_hash="x",
            password_plain="x",
            description="",
            enable=True,
        )
        self.account.policies.append(policy)
        self.db.add(self.account)
        self.db.commit()
        self.session = create_session(self.db, self.account)
        self.authorization = f"Bearer {self.session.access_token}"

    def tearDown(self) -> None:
        self.db.close()

    def create_device(self) -> Device:
        floor = Floor(name="1F", short_code="1F", description="")
        space_type = SpaceType(name="Machine room", short_code="machine")
        category = SystemCategory(name="Fire", short_code="fire", description="")
        device_type = DeviceType(name="Sensor", short_code="sensor", description="")
        self.db.add_all([floor, space_type, category, device_type])
        self.db.flush()
        space = Space(
            name="Room",
            type=space_type.id,
            floor_id=floor.id,
            short_code="A",
            description="",
            rent=False,
            rent_price_info="",
            space_code="1F-machineA",
        )
        self.db.add(space)
        self.db.flush()
        device = Device(
            floor_id=floor.id,
            space_id=space.id,
            serial_number="SERIAL-001",
            short_code="fire-sensor-SERIAL-001",
            device_code="1F-machineA-fire-sensor-SERIAL-001",
            system_category_id=category.id,
            device_type=device_type.id,
            device_name="Smoke Sensor",
            description="",
            status="正常运转",
        )
        device.monitoring_state = DeviceMonitoringState(
            monitoring_enabled=True,
            heartbeat_timeout_minutes=15,
            status_code="normal",
            status_source="manual",
        )
        self.db.add(device)
        self.db.commit()
        self.db.refresh(device)
        return device

    def test_fifty_thousand_rows_return_only_requested_page(self) -> None:
        now = datetime.utcnow()
        self.db.bulk_insert_mappings(
            AuditLog,
            [
                {
                    "actor_account": "load-test",
                    "actor_name": "Load Test",
                    "action": "update",
                    "module_key": "devices",
                    "target_type": "device",
                    "target_id": str(index),
                    "target_label": f"Device {index}",
                    "ip_address": "127.0.0.1",
                    "created_at": now,
                }
                for index in range(50_000)
            ],
        )
        self.db.bulk_insert_mappings(
            ModuleRecord,
            [
                {
                    "module_key": "work_records",
                    "data_json": json.dumps({"subject": f"Work {index}", "content": "inspection"}),
                    "file_path": "",
                    "user": "Load Test",
                    "created_at": now,
                    "updated_at": now,
                }
                for index in range(50_000)
            ],
        )
        self.db.commit()

        started = time.perf_counter()
        audit = list_audit_logs(
            page=250,
            page_size=100,
            q="",
            sort_by="created_at",
            sort_dir="desc",
            filters="",
            authorization=self.authorization,
            db=self.db,
        )
        audit_elapsed = time.perf_counter() - started
        self.assertEqual(len(audit["audit_logs"]), 100)
        self.assertEqual(audit["pagination"]["total"], 50_000)
        self.assertLess(audit_elapsed, 1.0)

        started = time.perf_counter()
        records = list_data(
            "work_records",
            page=100,
            page_size=50,
            q="inspection",
            sort_by="id",
            sort_dir="desc",
            filters="{}",
            sort_mode="smart",
            authorization=self.authorization,
            db=self.db,
        )
        record_elapsed = time.perf_counter() - started
        self.assertEqual(len(records["items"]), 50)
        self.assertEqual(records["pagination"]["total"], 50_000)
        self.assertLess(record_elapsed, 1.0)

    def test_import_validation_rolls_back_whole_workbook(self) -> None:
        request = make_request("POST", "/api/list-data/floors/import")
        failed = import_list_data(
            "floors",
            ImportPayload(rows=[{"name": "1F", "short_code": "1F"}, {"name": "2F", "short_code": ""}]),
            request,
            authorization=self.authorization,
            db=self.db,
        )
        self.assertFalse(failed["committed"])
        self.assertEqual(self.db.query(Floor).count(), 0)

        success = import_list_data(
            "floors",
            ImportPayload(rows=[{"name": "1F", "short_code": "1F"}, {"name": "2F", "short_code": "2F"}]),
            request,
            authorization=self.authorization,
            db=self.db,
        )
        self.assertTrue(success["committed"])
        self.assertEqual(success["created"], 2)
        self.assertEqual(self.db.query(Floor).count(), 2)

    def test_repair_summary_uses_taipei_local_deadline(self) -> None:
        self.db.add(
            ModuleRecord(
                module_key="maintenance_requests",
                data_json=json.dumps({"status": "new", "due_at": "2026-08-06T02:00"}),
                file_path="",
                user="Tester",
            )
        )
        self.db.commit()

        summary = repair_summary(self.db, datetime(2026, 8, 6, 10, 0, tzinfo=TAIPEI))

        self.assertEqual(summary["overdue"], 1)

    def test_status_heartbeat_is_idempotent_and_old_event_is_ignored(self) -> None:
        device = self.create_device()
        raw_key, prefix, key_hash = generate_integration_key()
        self.db.add(IntegrationCredential(id=1, key_hash=key_hash, key_prefix=prefix, created_by="Administrator"))
        self.db.commit()
        external_request = make_request(
            "PATCH",
            f"/api/integrations/v1/devices/{device.serial_number}/status",
            f"Bearer {raw_key}",
        )
        observed = datetime.now(timezone.utc)
        payload = DeviceStatusInput(status="warning", observed_at=observed, alarm_code="temperature", message="High")

        first = update_integration_device_status(device.serial_number, payload, external_request, db=self.db)
        second = update_integration_device_status(device.serial_number, payload, external_request, db=self.db)
        self.assertEqual(first["result"], "updated")
        self.assertEqual(second["result"], "unchanged")
        self.assertEqual(self.db.query(DeviceStatusEvent).count(), 1)
        self.assertEqual(self.db.query(AuditLog).filter(AuditLog.action == "device_status_update").count(), 1)

        with self.assertRaises(HTTPException) as context:
            update_integration_device_status(
                device.serial_number,
                DeviceStatusInput(status="normal", observed_at=observed - timedelta(minutes=1)),
                external_request,
                db=self.db,
            )
        self.assertEqual(context.exception.status_code, 409)
        self.db.refresh(device.monitoring_state)
        self.assertEqual(device.monitoring_state.status_code, "warning")

        device.monitoring_state.last_seen_at = datetime.utcnow() - timedelta(minutes=20)
        self.db.commit()
        health = monitoring_payload(device)
        self.assertEqual(health["status_code"], "warning")
        self.assertEqual(health["effective_status_code"], "offline")

    def test_key_rotation_invalidates_previous_key(self) -> None:
        internal_request = make_request("POST", "/api/integration-settings/device-monitoring/rotate-key")
        first = rotate_integration_key(internal_request, authorization=self.authorization, db=self.db)
        second = rotate_integration_key(internal_request, authorization=self.authorization, db=self.db)
        self.assertNotEqual(first["api_key"], second["api_key"])
        self.assertNotIn(second["api_key"], self.db.query(IntegrationCredential).one().key_hash)
        with self.assertRaises(HTTPException) as context:
            require_integration_credential(
                self.db,
                make_request("GET", "/api/integrations/v1/devices", f"Bearer {first['api_key']}"),
            )
        self.assertEqual(context.exception.status_code, 401)
        require_integration_credential(
            self.db,
            make_request("GET", "/api/integrations/v1/devices", f"Bearer {second['api_key']}"),
        )


if __name__ == "__main__":
    unittest.main()
