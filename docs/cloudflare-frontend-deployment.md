# Cloudflare 前端部署

本文档说明如何将 PokerMind 用户前台 `client` 和管理后台 `admin` 部署为两个独立的 Cloudflare Pages 项目，并通过 Pages Functions 将同源 `/api/*` 请求代理到现有后端。

## 推荐架构

```text
用户
 |
 +--> app.example.com   -> Cloudflare Pages: client
 |                         |
 |                         +--> /api/* Pages Function
 |                                  |
 |                                  v
 |                            后端 API 服务器
 |
 +--> admin.example.com -> Cloudflare Pages: admin
                           |
                           +--> /api/* Pages Function
                                    |
                                    v
                              后端 API 服务器
```

推荐为前台和后台创建两个 Pages 项目：

| 项目 | 建议 Pages 项目名 | 根目录 | 构建命令 | 输出目录 |
| --- | --- | --- | --- | --- |
| 用户前台 | `poker-mind-client` | `client` | `npm run build` | `dist` |
| 管理后台 | `poker-mind-admin` | `admin` | `npm run build` | `dist` |

Cloudflare Pages 支持一个 Monorepo 创建多个项目，并允许每个项目配置不同根目录和构建命令。

## 为什么使用 Pages Functions 代理 API

目前 `client/src/api/client.ts` 和 `admin/src/api/client.ts` 都使用：

```ts
baseURL: '/api'
```

使用同源 Pages Function 代理后：

- 不需要修改两套前端的 API 请求代码。
- 浏览器只请求当前 Cloudflare HTTPS 域名，不会发生混合内容问题。
- 无需直接向浏览器公开后端真实地址。
- Authorization 请求头可以原样转发。
- 前端和 API 不需要额外配置 CORS 域名白名单。

## 已生成的代理文件

项目已经包含以下同源 API 代理文件：

```text
client/functions/api/[[path]].ts
admin/functions/api/[[path]].ts
```

代理逻辑会读取各前端 `wrangler.jsonc` 中的 `API_ORIGIN`，并将 `/api/*` 请求转发到后端。

当前环境变量配置：

```text
API_ORIGIN=http://poker-api-origin.zouzhifeng.site
```

配置文件位置：

```text
client/wrangler.jsonc
admin/wrangler.jsonc
```

Cloudflare Workers 子请求不能直接访问裸 IP，否则会返回 `403 error code: 1003`。需要在 Cloudflare DNS 中创建：

```text
Type: A
Name: poker-api-origin
IPv4 address: 49.235.191.165
Proxy status: DNS only（灰云）
```

后续为源站配置 HTTPS 或 Cloudflare Tunnel 后，再将 `API_ORIGIN` 改为 HTTPS 地址。

`API_ORIGIN` 不是密钥，但应在 Production 和 Preview 环境中分别配置，避免预览版本误操作生产数据。

## 通过 Cloudflare Dashboard 部署

### 1. 准备代码仓库

将项目推送到 Cloudflare 支持的 Git 仓库，并确保以下命令本地通过：

```bash
npm run build -w client
npm run build -w admin
```

### 2. 创建用户前台 Pages 项目

进入 Cloudflare Dashboard：

1. 打开 **Workers & Pages**。
2. 选择 **Create application**。
3. 选择 **Pages** 和 **Import an existing Git repository**。
4. 选择 PokerMind 仓库。
5. 设置：

```text
Project name: poker-mind-client
Production branch: main
Root directory: client
Framework preset: Vue 或 Vite
Build command: npm run build
Build output directory: dist
```

建议环境变量：

```text
NODE_VERSION=20
API_ORIGIN=http://poker-api-origin.zouzhifeng.site
```

保存并执行首次部署。

### 3. 创建管理后台 Pages 项目

使用同一个 Git 仓库再创建一个 Pages 项目：

```text
Project name: poker-mind-admin
Production branch: main
Root directory: admin
Framework preset: Vue 或 Vite
Build command: npm run build
Build output directory: dist
```

配置同样的 `NODE_VERSION` 和 `API_ORIGIN`。

### 4. 配置构建监听路径

为了避免修改后端时触发两个前端同时构建，可以为项目设置构建监听路径：

前台：

```text
Include paths:
client/**
package.json
package-lock.json
```

后台：

```text
Include paths:
admin/**
package.json
package-lock.json
```

## Vue Router SPA 路由

两个前端都使用 `createWebHistory()`。

Cloudflare Pages 在项目没有顶层 `404.html` 时，会默认将其作为 SPA 处理，并将未知路径交给根页面。因此 `/battle`、`/players/:id`、`/users` 等路由通常无需额外配置。

如果后续新增自定义 `404.html`，需要显式添加 SPA 回退规则。在 `client/public/_redirects` 和 `admin/public/_redirects` 添加：

```text
/* /index.html 200
```

注意：不要让回退规则覆盖 `/api/*` Pages Function。

## 自定义域名

建议域名：

```text
app.example.com    -> poker-mind-client
admin.example.com  -> poker-mind-admin
api.example.com    -> 后端 API，可选
```

在每个 Pages 项目的 **Custom domains** 中添加对应域名。子域名可以通过 CNAME 指向 Pages 项目；根域名需要位于同一 Cloudflare 账户的 DNS Zone 中。

管理后台建议额外配置 Cloudflare Access，只允许指定邮箱或身份提供商登录访问后台页面。应用自身的管理员登录仍应保留，形成双层保护。

## 预览环境

Cloudflare Pages 会为分支和 Pull Request 创建预览部署。建议：

- Production 环境的 `API_ORIGIN` 指向生产 API。
- Preview 环境的 `API_ORIGIN` 指向测试 API。
- 不要让未知贡献者的预览部署连接生产 API。
- 为 Preview 域名添加 `X-Robots-Tag: noindex`。

可以在 `public/_headers` 中配置静态资源安全响应头：

```text
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

https://:project.pages.dev/*
  X-Robots-Tag: noindex

https://:version.:project.pages.dev/*
  X-Robots-Tag: noindex
```

注意：`_headers` 不会自动应用到 Pages Functions 返回的响应。

## 使用 Wrangler 手动部署

Dashboard Git 集成适合日常自动部署。临时或 CI 手动发布时，可以使用 Wrangler Direct Upload：

```bash
npm install -D wrangler@latest
npx wrangler login

npm run build -w client
(cd client && npx wrangler pages deploy dist --project-name=poker-mind-client)

npm run build -w admin
(cd admin && npx wrangler pages deploy dist --project-name=poker-mind-admin)
```

预览分支部署：

```bash
(cd client && npx wrangler pages deploy dist \
  --project-name=poker-mind-client \
  --branch=staging)
```

Wrangler 命令需要在对应前端根目录执行，因为 Cloudflare 只会上传命令执行目录下的 `functions` 文件夹。Dashboard 的拖放上传不支持编译 Pages Functions。

注意：Direct Upload 项目和 Git 集成项目的工作流不同。团队长期使用时建议优先选择 Git 集成。

## 上线验证清单

前台：

- `/login` 可以打开。
- 登录后刷新 `/battle` 不会返回 404。
- `/api/health` 返回 `{"status":"ok"}`。
- 创建、编辑和查看对手正常。
- 实时对战页面可以加载对手库。

后台：

- `/login` 可以打开。
- 管理员可以登录。
- 刷新 `/users` 不会返回 404。
- 用户列表与用户创建接口正常。

网络与安全：

- 浏览器控制台没有 CORS 或 Mixed Content 错误。
- Preview 环境不会访问生产 API。
- 管理后台已启用 Cloudflare Access 或其他访问限制。
- 后端 API 已配置数据库备份和 HTTPS 升级计划。

## 官方参考

- [Cloudflare Pages 构建配置](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Cloudflare Pages Monorepo](https://developers.cloudflare.com/pages/configuration/monorepos/)
- [Cloudflare Pages SPA 路由](https://developers.cloudflare.com/pages/configuration/serving-pages/)
- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
- [Cloudflare Pages Functions 入门](https://developers.cloudflare.com/pages/functions/get-started/)
- [Cloudflare Pages 自定义域名](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
- [Cloudflare Pages Headers](https://developers.cloudflare.com/pages/configuration/headers/)
