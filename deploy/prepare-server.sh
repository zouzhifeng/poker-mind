#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

systemctl disable --now my-express.service nginx.service postgresql.service 2>/dev/null || true
systemctl disable --now postgresql@14-main.service 2>/dev/null || true
rm -f /etc/systemd/system/my-express.service
systemctl daemon-reload

pkill -f '/var/backend/my-express' 2>/dev/null || true
rm -rf /var/backend/my-express /etc/my-express /var/www/resume

apt-get purge -y 'postgresql*' nginx nginx-common nginx-core || true
apt-get autoremove -y --purge
rm -rf /var/lib/postgresql /etc/postgresql /etc/postgresql-common

apt-get update
apt-get install -y ca-certificates curl docker.io docker-compose-v2

mkdir -p /etc/docker
cat > /etc/docker/daemon.json <<'EOF'
{"registry-mirrors":["https://docker.m.daocloud.io","https://docker.1ms.run","https://dockerproxy.net"]}
EOF

systemctl enable --now docker
usermod -aG docker ubuntu

docker version
docker compose version
