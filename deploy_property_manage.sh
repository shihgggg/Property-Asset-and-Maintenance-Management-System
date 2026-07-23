#!/usr/bin/env bash
set -euo pipefail

DEPLOY="/home/ubuntu/property_manage_system"
ZIP="/home/ubuntu/property_manage_system.zip"
BACKUP="/home/ubuntu/property_manage_system_backup_$(date +%Y%m%d%H%M%S)"
SERVICE="/etc/systemd/system/property-manage.service"

sudo apt-get update
sudo apt-get install -y python3-venv python3-pip

if systemctl list-unit-files | grep -q '^property-manage.service'; then
  sudo systemctl stop property-manage.service || true
fi

if [ -d "$DEPLOY" ]; then
  mv "$DEPLOY" "$BACKUP"
fi

rm -rf /home/ubuntu/teamwork_space_system
python3 -m zipfile -e "$ZIP" /home/ubuntu
mv /home/ubuntu/teamwork_space_system "$DEPLOY"

mkdir -p "$DEPLOY/backend/data" "$DEPLOY/backend/storage"
if [ -d "$BACKUP/backend/data" ]; then
  cp -a "$BACKUP/backend/data/." "$DEPLOY/backend/data/"
fi
if [ -d "$BACKUP/backend/storage" ]; then
  cp -a "$BACKUP/backend/storage/." "$DEPLOY/backend/storage/"
fi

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
  'WantedBy=multi-user.target' | sudo tee "$SERVICE" >/dev/null

sudo systemctl daemon-reload
sudo systemctl enable property-manage.service
sudo systemctl restart property-manage.service

sleep 3
sudo systemctl --no-pager --full status property-manage.service | sed -n '1,18p'
curl -fsS http://127.0.0.1:8010/health
echo
