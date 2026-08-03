#!/usr/bin/env bash
set -Eeuo pipefail

DEPLOY="/home/ubuntu/property_manage_system"
ZIP="/home/ubuntu/property_manage_system.zip"
STAMP="$(date +%Y%m%d%H%M%S)"
BACKUP="/home/ubuntu/property_manage_system_backup_${STAMP}"
FAILED="/home/ubuntu/property_manage_system_failed_${STAMP}"
EXTRACT="/home/ubuntu/property_manage_extract_${STAMP}"
RELEASE="/home/ubuntu/property_manage_release_${STAMP}"
SERVICE_FILE="/etc/systemd/system/property-manage.service"
SERVICE_NAME="property-manage.service"
SERVICE_STOPPED=0
HAD_DEPLOY=0

cleanup_extract() {
  if [[ -d "$EXTRACT" && "$EXTRACT" == /home/ubuntu/property_manage_extract_* ]]; then
    rm -rf -- "$EXTRACT"
  fi
}

rollback() {
  local exit_code=$?
  trap - ERR
  set +e
  echo "Deployment failed. Restoring the previous release." >&2
  if [[ "$SERVICE_STOPPED" -eq 1 ]]; then
    sudo systemctl stop "$SERVICE_NAME" >/dev/null 2>&1 || true
  fi
  if [[ "$HAD_DEPLOY" -eq 1 && -d "$BACKUP" ]]; then
    if [[ -d "$DEPLOY" ]]; then
      mv "$DEPLOY" "$FAILED"
    fi
    mv "$BACKUP" "$DEPLOY"
  fi
  if [[ "$SERVICE_STOPPED" -eq 1 && -d "$DEPLOY" ]]; then
    sudo systemctl daemon-reload || true
    sudo systemctl restart "$SERVICE_NAME" || true
  fi
  cleanup_extract
  exit "$exit_code"
}

trap rollback ERR

if [[ ! -f "$ZIP" ]]; then
  echo "Deployment archive not found: $ZIP" >&2
  exit 1
fi

sudo apt-get update
sudo apt-get install -y python3-venv python3-pip diffutils

mkdir -p "$EXTRACT"
python3 -m zipfile -e "$ZIP" "$EXTRACT"
if [[ ! -d "$EXTRACT/teamwork_space_system/backend" || ! -d "$EXTRACT/teamwork_space_system/frontend" ]]; then
  echo "Deployment archive does not contain the expected application folders." >&2
  exit 1
fi
mv "$EXTRACT/teamwork_space_system" "$RELEASE"

if systemctl list-unit-files | grep -q '^property-manage.service'; then
  sudo systemctl stop "$SERVICE_NAME" || true
  SERVICE_STOPPED=1
fi

if [[ -d "$DEPLOY" ]]; then
  mv "$DEPLOY" "$BACKUP"
  HAD_DEPLOY=1
fi

if [[ "$HAD_DEPLOY" -eq 1 ]]; then
  database_bytes="$(stat -c '%s' "$BACKUP/backend/data/teamwork_space.db" 2>/dev/null || printf '0')"
  storage_files="$(find "$BACKUP/backend/storage" -type f 2>/dev/null | wc -l)"
  storage_bytes="$(du -sb "$BACKUP/backend/storage" 2>/dev/null | cut -f1 || printf '0')"
  echo "Preserving database bytes: $database_bytes"
  echo "Preserving storage files: $storage_files, bytes: $storage_bytes"
fi

if [[ "$RELEASE" != /home/ubuntu/property_manage_release_* ]]; then
  echo "Unsafe release path: $RELEASE" >&2
  exit 1
fi
rm -rf -- "$RELEASE/backend/data" "$RELEASE/backend/storage"
mkdir -p "$RELEASE/backend/data" "$RELEASE/backend/storage"

if [[ "$HAD_DEPLOY" -eq 1 && -d "$BACKUP/backend/data" ]]; then
  cp -a "$BACKUP/backend/data/." "$RELEASE/backend/data/"
  diff -qr "$BACKUP/backend/data" "$RELEASE/backend/data"
fi
if [[ "$HAD_DEPLOY" -eq 1 && -d "$BACKUP/backend/storage" ]]; then
  cp -a "$BACKUP/backend/storage/." "$RELEASE/backend/storage/"
  diff -qr "$BACKUP/backend/storage" "$RELEASE/backend/storage"
fi

database_file="$RELEASE/backend/data/teamwork_space.db"
if [[ "$HAD_DEPLOY" -eq 1 && -f "$BACKUP/backend/data/teamwork_space.db" ]]; then
  if [[ ! -f "$database_file" ]]; then
    echo "The preserved database is missing from the new release." >&2
    exit 1
  fi
  python3 -c 'import sqlite3, sys; connection = sqlite3.connect(sys.argv[1]); result = connection.execute("PRAGMA quick_check").fetchone()[0]; connection.close(); print("SQLite quick_check:", result); raise SystemExit(0 if result == "ok" else 1)' "$database_file"
fi

mv "$RELEASE" "$DEPLOY"

cd "$DEPLOY/backend"
python3 -m venv .venv
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/pip install -r requirements.txt

printf '%s\n' \
  '[Unit]' \
  'Description=Property Asset and Maintenance Management System' \
  'After=network.target' \
  '' \
  '[Service]' \
  'User=ubuntu' \
  'WorkingDirectory=/home/ubuntu/property_manage_system/backend' \
  'ExecStart=/home/ubuntu/property_manage_system/backend/.venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8010' \
  'Restart=always' \
  'RestartSec=3' \
  '' \
  '[Install]' \
  'WantedBy=multi-user.target' | sudo tee "$SERVICE_FILE" >/dev/null

sudo systemctl daemon-reload
sudo systemctl enable "$SERVICE_NAME"
sudo systemctl restart "$SERVICE_NAME"

healthy=0
for _attempt in $(seq 1 20); do
  if curl -fsS http://127.0.0.1:8010/health >/dev/null; then
    healthy=1
    break
  fi
  sleep 1
done
if [[ "$healthy" -ne 1 ]]; then
  SERVICE_STOPPED=1
  echo "Health check failed after deployment." >&2
  false
fi

if [[ -f "$DEPLOY/backend/data/teamwork_space.db" ]]; then
  "$DEPLOY/backend/.venv/bin/python" -c 'import sqlite3, sys; connection = sqlite3.connect(sys.argv[1]); result = connection.execute("PRAGMA quick_check").fetchone()[0]; connection.close(); print("Post-deploy SQLite quick_check:", result); raise SystemExit(0 if result == "ok" else 1)' "$DEPLOY/backend/data/teamwork_space.db"
fi

SERVICE_STOPPED=0
cleanup_extract
trap - ERR
sudo systemctl --no-pager --full status "$SERVICE_NAME" | sed -n '1,18p'
curl -fsS http://127.0.0.1:8010/health
echo
echo "Deployment completed. Preserved backup: $BACKUP"
