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
- `server/docker-entrypoint.sh`：启动时执行数据库迁移、种子数据和 API。
- `docker-compose.server.yml`：编排 API、PostgreSQL、健康检查和数据卷。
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

### 2. 上传项目

只上传生产构建所需内容，不上传 `.env`、`node_modules` 和 `dist`。

```bash
tar -czf /tmp/poker-mind-deploy.tar.gz \
  .dockerignore \
  docker-compose.server.yml \
  package.json \
  package-lock.json \
  admin/package.json \
  client/package.json \
  server

scp /tmp/poker-mind-deploy.tar.gz ubuntu@49.235.191.165:/tmp/
```

在服务器解压：

```bash
sudo rm -rf /opt/poker-mind
sudo mkdir -p /opt/poker-mind
sudo tar -xzf /tmp/poker-mind-deploy.tar.gz -C /opt/poker-mind
sudo chown -R ubuntu:ubuntu /opt/poker-mind
```

### 3. 创建生产环境变量

在服务器创建 `/opt/poker-mind/.env`：

```dotenv
POSTGRES_USER=poker_mind
POSTGRES_PASSWORD=<生成的数据库强密码>
POSTGRES_DB=poker_mind
JWT_SECRET=<生成的 JWT 强密钥>
JWT_EXPIRES_IN=7d
ADMIN_INIT_PASSWORD=<生成的管理员初始强密码>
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

### 4. 构建并启动

```bash
cd /opt/poker-mind
sudo docker compose --env-file .env -f docker-compose.server.yml up -d --build
```

启动过程中会自动：

1. 等待 PostgreSQL 健康。
2. 执行 `prisma migrate deploy`。
3. 执行幂等 seed，创建预设标签和管理员账号。
4. 启动 Express API。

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

上传新代码后执行：

```bash
cd /opt/poker-mind
sudo docker compose --env-file .env -f docker-compose.server.yml up -d --build
sudo docker compose --env-file .env -f docker-compose.server.yml ps
```

更新不会删除 PostgreSQL 数据卷。新迁移会在 API 容器启动时自动执行。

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

# 启动已有容器
sudo docker compose --env-file .env -f docker-compose.server.yml up -d

# 清理未使用的镜像和构建缓存
sudo docker image prune -f
sudo docker builder prune -f
```

不要执行下面的命令，除非明确要永久删除生产数据库：

```bash
sudo docker compose --env-file .env -f docker-compose.server.yml down -v
```

## 数据库备份与恢复

备份：

```bash
cd /opt/poker-mind
sudo docker compose --env-file .env -f docker-compose.server.yml exec -T postgres \
  pg_dump -U poker_mind -d poker_mind > poker-mind-$(date +%F).sql
```

恢复：

```bash
cat poker-mind-YYYY-MM-DD.sql | \
sudo docker compose --env-file .env -f docker-compose.server.yml exec -T postgres \
  psql -U poker_mind -d poker_mind
```

## 安全建议

- 将服务器登录改为 SSH 密钥，并关闭密码登录。
- 不要公开 PostgreSQL `5432` 端口。
- 前端正式上线前，为 API 配置 HTTPS 域名或使用 Cloudflare Pages Functions 同源代理。
- 定期备份数据库卷，并将备份保存到服务器之外。
- 定期检查 `npm audit`、Docker 镜像更新和系统安全更新。

