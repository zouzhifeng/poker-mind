#!/usr/bin/env bash

set -Eeuo pipefail

if [[ "$#" -ne 3 ]]; then
  echo "用法: deploy-production.sh <部署目录> <新镜像> <提交 SHA>" >&2
  exit 2
fi

readonly DEPLOY_PATH="$1"
readonly NEW_IMAGE="$2"
readonly DEPLOY_SHA="$3"
readonly COMPOSE_FILE="$DEPLOY_PATH/docker-compose.server.yml"
readonly BACKUP_DIR="$DEPLOY_PATH/backups"
readonly LOCK_FILE="/tmp/poker-mind-production-deploy.lock"
readonly UPLOADED_COMPOSE="/tmp/docker-compose.server.yml"
readonly UPLOADED_SCRIPT="/tmp/deploy-production.sh"

BACKUP_TMP=""
LOGGED_IN=0
DEPLOY_REPLACED=0
PREVIOUS_IMAGE=""

cleanup() {
  local exit_code="$1"
  trap - EXIT
  set +e

  if [[ "$LOGGED_IN" -eq 1 ]]; then
    sudo docker logout ghcr.io >/dev/null 2>&1
  fi

  if [[ -n "$BACKUP_TMP" ]]; then
    sudo rm -f "$BACKUP_TMP"
  fi

  sudo rm -f "$UPLOADED_COMPOSE" "$UPLOADED_SCRIPT"
  exit "$exit_code"
}

wait_for_health() {
  local attempt
  for attempt in $(seq 1 30); do
    if curl --fail --silent --show-error --max-time 3 \
      http://127.0.0.1:3400/api/health >/dev/null; then
      return 0
    fi
    sleep 2
  done
  return 1
}

pull_image() {
  local attempt
  for attempt in 1 2 3; do
    echo "拉取镜像，第 ${attempt}/3 次尝试。"
    if timeout 45m "${compose_new[@]}" pull --quiet api; then
      return 0
    fi

    if [[ "$attempt" -lt 3 ]]; then
      echo "镜像拉取中断，15 秒后继续复用已完成的镜像层。" >&2
      sleep 15
    fi
  done
  return 1
}

rollback_on_error() {
  local exit_code="$?"
  trap - ERR
  set +e

  if [[ "$DEPLOY_REPLACED" -eq 1 && -n "$PREVIOUS_IMAGE" ]]; then
    echo "部署失败，正在恢复上一镜像：$PREVIOUS_IMAGE" >&2
    sudo env API_IMAGE="$PREVIOUS_IMAGE" \
      docker compose --env-file "$DEPLOY_PATH/.env" -f "$COMPOSE_FILE" \
      up -d --no-deps --force-recreate api

    if wait_for_health; then
      echo "上一版本已恢复且健康检查通过。" >&2
    else
      echo "上一版本已恢复，但健康检查仍未通过，请立即人工处理。" >&2
    fi
  fi

  exit "$exit_code"
}

trap 'cleanup $?' EXIT
trap rollback_on_error ERR

if [[ ! -f "$UPLOADED_COMPOSE" ]]; then
  echo "缺少上传的 Docker Compose 文件：$UPLOADED_COMPOSE" >&2
  exit 1
fi

if [[ ! -f "$DEPLOY_PATH/.env" ]]; then
  echo "缺少生产环境变量文件：$DEPLOY_PATH/.env" >&2
  exit 1
fi

REGISTRY_TOKEN="$(cat)"
if [[ -z "$REGISTRY_TOKEN" || -z "${GHCR_USERNAME:-}" ]]; then
  echo "缺少 GHCR 拉取凭据。" >&2
  exit 1
fi

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "已有生产发布正在执行，本次发布已拒绝。" >&2
  exit 1
fi

printf '%s' "$REGISTRY_TOKEN" | \
  sudo docker login ghcr.io --username "$GHCR_USERNAME" --password-stdin
unset REGISTRY_TOKEN
LOGGED_IN=1

sudo install -m 0644 "$UPLOADED_COMPOSE" "$COMPOSE_FILE"

compose_new=(
  sudo env "API_IMAGE=$NEW_IMAGE"
  docker compose
  --env-file "$DEPLOY_PATH/.env"
  -f "$COMPOSE_FILE"
)

previous_container_id="$("${compose_new[@]}" ps -q api 2>/dev/null || true)"
if [[ -n "$previous_container_id" ]]; then
  PREVIOUS_IMAGE="$(
    sudo docker inspect --format '{{.Config.Image}}' "$previous_container_id"
  )"
fi

echo "拉取不可变镜像：$NEW_IMAGE"
pull_image

sudo install -d -m 0700 "$BACKUP_DIR"
backup_timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup_file="$BACKUP_DIR/poker-mind-${backup_timestamp}-${DEPLOY_SHA}.dump"
BACKUP_TMP="${backup_file}.tmp"

echo "迁移前备份数据库：$backup_file"
"${compose_new[@]}" exec -T postgres \
  sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' | \
  sudo tee "$BACKUP_TMP" >/dev/null
sudo test -s "$BACKUP_TMP"
sudo cat "$BACKUP_TMP" | \
  "${compose_new[@]}" exec -T postgres pg_restore -l >/dev/null
sudo mv "$BACKUP_TMP" "$backup_file"
BACKUP_TMP=""
sudo find "$BACKUP_DIR" -type f -name '*.dump' -mtime +14 -delete

echo "执行 Prisma 生产迁移。"
timeout 5m "${compose_new[@]}" run --rm --no-deps \
  --entrypoint npx api \
  prisma migrate deploy --schema=server/prisma/schema.prisma

echo "同步幂等种子数据。"
timeout 5m "${compose_new[@]}" run --rm --no-deps \
  --entrypoint npm api \
  run prisma:seed -w server

echo "替换 API 容器。"
DEPLOY_REPLACED=1
timeout 5m "${compose_new[@]}" up -d --no-deps --force-recreate api

if ! wait_for_health; then
  "${compose_new[@]}" ps
  "${compose_new[@]}" logs --tail=100 api
  false
fi

DEPLOY_REPLACED=0
printf '%s\n' "$NEW_IMAGE" | sudo tee "$DEPLOY_PATH/.deployed-image" >/dev/null
echo "发布成功，健康检查通过：$NEW_IMAGE"
