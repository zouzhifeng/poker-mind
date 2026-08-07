# 后端 Docker 部署与运维

本文档记录 PokerMind 后端在 Ubuntu 服务器上的生产部署方式。部署使用 Docker Compose 运行 Express API 和 PostgreSQL，数据库不直接暴露到公网。

## 当前生产环境

| 项目 | 配置 |
| --- | --- |
| 服务器 | `49.235.191.165` |
| SSH 用户 | `ubuntu` |
| 部署目录 | `/opt/poker-mind` |
| 健康检查 | `http://49.235.191.165/api/health` |
| API 端口 | `80`、`3400` |
| 数据库 | Docker 内部 PostgreSQL 16 |
| 镜像交付 | GitHub 上传源码包，服务器本地缓存构建 |
| Compose 文件 | `docker-compose.server.yml` |

生产密码、JWT 密钥和数据库密码只保存在服务器 `/opt/poker-mind/.env`，不要写入 Git、部署文档或聊天记录。

## 部署结构

```text
Internet
   |
   | HTTP :80 / :3400
   v
poker-mind-api-1
   |
   | Docker internal network :5432
   v
poker-mind-postgres-1
   |
   v
poker-mind_postgres_data
```

相关文件：

- `server/Dockerfile`：构建后端镜像。
- `server/docker-entrypoint.sh`：只启动 Express API。
- `server/scripts/deploy-production.sh`：生产部署锁、备份、迁移、健康检查和回滚。
- `docker-compose.server.yml`：编排 API、PostgreSQL、健康检查和数据卷。
- `.github/workflows/deploy-server.yml`：在 GitHub 校验构建、打包源码并触发生产部署。
- `deploy/prepare-server.sh`：清理旧应用服务并安装 Docker。

## 首次部署

### 1. 准备服务器

以下操作会移除服务器上的 Nginx、本机 PostgreSQL 和旧 `my-express` 服务。执行前必须确认服务器不再需要这些服务及其数据。

```bash
scp deploy/prepare-server.sh ubuntu@49.235.191.165:/tmp/prepare-server.sh
ssh ubuntu@49.235.191.165
sudo bash /tmp/prepare-server.sh
```

脚本会保留 SSH、网络、日志、云主机代理等系统必要服务。

### 2. 上传部署文件

服务器需要保留 Docker 构建缓存、Compose 文件、生产环境变量和自动备份：

```bash
sudo mkdir -p /opt/poker-mind
scp docker-compose.server.yml ubuntu@49.235.191.165:/tmp/
ssh ubuntu@49.235.191.165 \
  'sudo install -m 0644 /tmp/docker-compose.server.yml /opt/poker-mind/docker-compose.server.yml'
```

### 3. 创建生产环境变量

在服务器创建 `/opt/poker-mind/.env`：

```dotenv
POSTGRES_USER=poker_mind
POSTGRES_PASSWORD=<生成的数据库强密码>
POSTGRES_DB=poker_mind
JWT_SECRET=<生成的 JWT 强密钥>
JWT_EXPIRES_IN=7d
ADMIN_JWT_SECRET=<生成的后台 JWT 独立强密钥>
ADMIN_JWT_EXPIRES_IN=7d
ADMIN_INIT_PASSWORD=<生成的管理员初始强密码>
AI_ENABLED=true
AI_PROVIDER=deepseek
AI_BASE_URL=https://api.deepseek.com
AI_MODEL=deepseek-v4-flash
AI_TIMEOUT_MS=90000
AI_MAX_OUTPUT_TOKENS=8000
```

设置严格权限：

```bash
sudo chown root:root /opt/poker-mind/.env
sudo chmod 600 /opt/poker-mind/.env
```

可以使用以下命令生成随机值：

```bash
openssl rand -hex 24
openssl rand -hex 32
```

`ADMIN_JWT_SECRET` 用于后台管理员独立登录令牌，建议与 `JWT_SECRET` 分别生成。
为了兼容尚未补充该变量的既有部署，未设置时服务端会回退使用
`JWT_SECRET`，不会使用公开的固定默认密钥。补充该变量后，已有后台登录令牌会失效，
管理员需要重新登录。

### 配置 AI 复盘密钥

AI API Key 不写入 `.env`、Compose、镜像或 Git。先在宿主机创建只允许
`root` 读取的密钥文件：

```bash
sudo install -d -m 700 -o root -g root /opt/poker-mind/secrets
sudo install -m 600 -o root -g root /dev/null /opt/poker-mind/secrets/ai_api_key
read -rsp '请输入 AI API Key：' AI_API_KEY_VALUE
printf '\n'
printf '%s' "$AI_API_KEY_VALUE" | sudo tee /opt/poker-mind/secrets/ai_api_key >/dev/null
unset AI_API_KEY_VALUE
sudo stat -c '%U:%G %a %n' /opt/poker-mind/secrets/ai_api_key
```

部署时该文件会以只读方式挂载到 API 容器的
`/run/secrets/ai_api_key`。不要使用 `cat` 检查内容，也不要在命令行中直接
写出真实 Key。轮换密钥后重启 API 容器即可生效：

```bash
cd /opt/poker-mind
sudo docker compose --env-file .env -f docker-compose.server.yml restart api
```

### 4. 首次发布

正常发布由 GitHub Actions 完成。推送后端相关改动到 `main`，或者在
GitHub Actions 中手动运行 `Deploy server`。

流水线会：

1. 在 GitHub Runner 校验 Compose 和生产部署脚本。
2. 使用 TypeScript 和 Prisma 校验后端可以正常构建。
3. 通过 SSH 向服务器上传当前 Commit 的最小构建上下文。
4. 服务器取得部署锁，使用本地 Docker 层缓存构建 Commit SHA 不可变镜像。
5. 依赖清单没有变化时，直接复用已有的 `npm ci` 镜像层。
6. 生成并校验迁移前数据库备份。
7. 使用新镜像单独执行 Prisma Migration 和幂等 seed。
8. 替换 API 容器并执行健康检查。
9. 健康检查失败时恢复上一 API 镜像。

## 验证部署

检查容器：

```bash
cd /opt/poker-mind
sudo docker compose --env-file .env -f docker-compose.server.yml ps
```

API 和 PostgreSQL 都应显示为 `healthy`。

检查日志：

```bash
sudo docker compose --env-file .env -f docker-compose.server.yml logs --tail=100 api
sudo docker compose --env-file .env -f docker-compose.server.yml logs --tail=100 postgres
```

检查健康接口：

```bash
curl http://127.0.0.1/api/health
curl http://49.235.191.165/api/health
```

预期响应：

```json
{"status":"ok"}
```

## 日常更新

将后端相关代码推送到 `main` 即可。生产服务器会执行 `docker build`，但
不会再从 GHCR 拉取应用镜像。`package-lock.json` 没有变化时会复用依赖层，
通常只重新复制源码并编译；依赖或基础镜像变更后，第一次构建会相对较慢。

首次切换到本地构建时，脚本会把当前正在运行且已验证兼容的 API 镜像标记为
`poker-mind-api-build-base:local`。普通发布固定复用该基座，不访问 Docker Hub；
只有 `package-lock.json` 变化时才重新执行 `npm ci`，成功后更新本地构建基座。

生产实际运行的镜像记录在：

```bash
sudo cat /opt/poker-mind/.deployed-image
```

更新不会删除 PostgreSQL 数据卷。迁移在替换 API 容器之前独立执行，API
容器启动时不会重复运行迁移或 seed。

## 常用运维命令

```bash
# 查看运行状态
sudo docker compose --env-file .env -f docker-compose.server.yml ps

# 实时查看 API 日志
sudo docker compose --env-file .env -f docker-compose.server.yml logs -f api

# 重启 API
sudo docker compose --env-file .env -f docker-compose.server.yml restart api

# 停止服务，但保留数据库数据卷
sudo docker compose --env-file .env -f docker-compose.server.yml down

# 使用记录的不可变镜像启动已有服务
API_IMAGE="$(sudo cat /opt/poker-mind/.deployed-image)" \
  sudo -E docker compose --env-file .env -f docker-compose.server.yml up -d

# 清理未使用的镜像
sudo docker image prune -f
```

不要执行下面的命令，除非明确要永久删除生产数据库：

```bash
sudo docker compose --env-file .env -f docker-compose.server.yml down -v
```

## 数据库备份与恢复

每次生产迁移前，发布脚本会自动创建 PostgreSQL 自定义格式备份：

```bash
/opt/poker-mind/backups/poker-mind-<UTC时间>-<Commit SHA>.dump
```

备份会使用 `pg_restore -l` 校验，服务器自动删除超过 14 天的备份。数据库
不会在发布失败时自动恢复，防止覆盖发布期间产生的数据。

需要人工恢复时，应先停止 API 并确认目标备份：

```bash
sudo cat /opt/poker-mind/backups/<备份文件>.dump | \
sudo docker compose --env-file .env -f docker-compose.server.yml exec -T postgres \
  pg_restore --clean --if-exists -U poker_mind -d poker_mind
```

恢复属于破坏性操作，执行前应额外制作一份当前数据库备份。

## 部署锁与回滚边界

- `/tmp/poker-mind-production-deploy.lock` 保证服务器同一时间只有一个发布。
- GitHub Actions 同时使用 `production-server-deploy` 并发组对发布排队。
- 单次本地镜像构建最长 30 分钟；迁移和容器替换最长 5 分钟，避免 SSH
  断开后永久挂起。
- 新容器健康检查失败时，脚本自动恢复上一个镜像并再次检查健康状态。
- 数据库迁移不会自动反向回滚；生产迁移必须保持向后兼容。
- 如果备份、迁移或 seed 在替换容器前失败，旧 API 会继续运行。

## 安全建议

- 将服务器登录改为 SSH 密钥，并关闭密码登录。
- 不要公开 PostgreSQL `5432` 端口。
- 前端正式上线前，为 API 配置 HTTPS 域名或使用 Cloudflare Pages Functions 同源代理。
- 定期备份数据库卷，并将备份保存到服务器之外。
- 定期检查 `npm audit`、Docker 镜像更新和系统安全更新。
