from __future__ import annotations

from sqlalchemy import Engine, text


MIGRATIONS = [
    (
        "20260805_01_list_indexes",
        [
            "CREATE INDEX IF NOT EXISTS ix_audit_logs_created_id ON audit_logs(created_at DESC, id DESC)",
            "CREATE INDEX IF NOT EXISTS ix_audit_logs_actor_created ON audit_logs(actor_account, created_at DESC)",
            "CREATE INDEX IF NOT EXISTS ix_audit_logs_action_created ON audit_logs(action, created_at DESC)",
            "CREATE INDEX IF NOT EXISTS ix_audit_logs_module_created ON audit_logs(module_key, created_at DESC)",
            "CREATE INDEX IF NOT EXISTS ix_module_records_module_updated ON module_records(module_key, updated_at DESC)",
            "CREATE INDEX IF NOT EXISTS ix_managed_documents_service_upload ON managed_documents(service_key, upload_time DESC)",
        ],
    ),
    (
        "20260805_02_unique_device_serial",
        [
            "UPDATE devices SET serial_number = trim(serial_number)",
            "CREATE UNIQUE INDEX IF NOT EXISTS ux_devices_serial_nocase ON devices(serial_number COLLATE NOCASE)",
        ],
    ),
    (
        "20260805_03_device_monitoring_backfill",
        [
            "INSERT OR IGNORE INTO device_monitoring_states "
            "(device_id, monitoring_enabled, heartbeat_timeout_minutes, status_code, alarm_code, message, status_source, catalog_updated_at) "
            "SELECT id, 0, 15, CASE "
            "WHEN status IN ('異常警示', '异常警示') THEN 'warning' "
            "WHEN status IN ('過載跳脫', '过载跳脱', '故障停機', '故障停机') THEN 'fault' "
            "WHEN status IN ('中斷連線', '中断连线') THEN 'offline' "
            "WHEN status IN ('維修中', '维修中') THEN 'maintenance' "
            "ELSE 'normal' END, "
            "CASE WHEN status IN ('過載跳脫', '过载跳脱') THEN 'overload_trip' ELSE '' END, "
            "'', 'manual', CURRENT_TIMESTAMP FROM devices",
            "UPDATE devices SET status = '故障停机' WHERE status IN ('過載跳脫', '过载跳脱')",
        ],
    ),
    (
        "20260805_04_operational_indexes",
        [
            "CREATE INDEX IF NOT EXISTS ix_devices_status ON devices(status)",
            "CREATE INDEX IF NOT EXISTS ix_module_records_module_created ON module_records(module_key, created_at DESC)",
            "CREATE INDEX IF NOT EXISTS ix_module_records_repair_status ON module_records(module_key, json_extract(data_json, '$.status'))",
            "CREATE INDEX IF NOT EXISTS ix_module_records_repair_due ON module_records(module_key, json_extract(data_json, '$.due_at'))",
            "CREATE INDEX IF NOT EXISTS ix_module_records_license_due ON module_records(module_key, json_extract(data_json, '$.valid_until'))",
            "CREATE INDEX IF NOT EXISTS ix_module_records_rental_due ON module_records(module_key, json_extract(data_json, '$.due_time'), json_extract(data_json, '$.return_time'))",
        ],
    ),
]


def run_migrations(engine: Engine) -> None:
    with engine.begin() as connection:
        duplicates = connection.execute(
            text(
                "SELECT lower(trim(serial_number)) AS serial, COUNT(*) AS total "
                "FROM devices GROUP BY lower(trim(serial_number)) HAVING COUNT(*) > 1 LIMIT 1"
            )
        ).first()
        if duplicates:
            raise RuntimeError(f"Duplicate device serial number blocks migration: {duplicates.serial}")

        applied = {
            row[0]
            for row in connection.execute(text("SELECT version FROM schema_migrations")).all()
        }
        for version, statements in MIGRATIONS:
            if version in applied:
                continue
            for statement in statements:
                connection.execute(text(statement))
            connection.execute(
                text("INSERT INTO schema_migrations(version, applied_at) VALUES (:version, CURRENT_TIMESTAMP)"),
                {"version": version},
            )
