# PokerMind 1 期执行方案

> 基于 [`plan.md`](./plan.md) 1 期范围生成的详细任务清单，后续所有开发工作以此文档为准。

---

## 目录

1. [项目结构](#1-项目结构)
2. [技术栈确认](#2-技术栈确认)
3. [数据库设计](#3-数据库设计)
4. [后端 API 规格](#4-后端-api-规格)
5. [前端路由与页面](#5-前端路由与页面)
6. [组件树总览](#6-组件树总览)
7. [Store 设计（Pinia）](#7-store-设计pinia)
8. [任务拆解（按执行顺序）](#8-任务拆解按执行顺序)
9. [验收清单](#9-验收清单)

---

## 1. 项目结构

```
poker-mind/
├── docs/
│   ├── plan.md
│   └── phase1-execution.md          # 本文件
├── client/                          # 前端 Vue3 + Vite
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── src/
│   │   ├── main.ts
│   │   ├── App.vue
│   │   ├── router/
│   │   │   └── index.ts
│   │   ├── stores/
│   │   │   ├── auth.ts              # 登录态
│   │   │   ├── player.ts            # 对手 CRUD
│   │   │   ├── tag.ts               # 标签 CRUD
│   │   │   └── share.ts             # 共享发现 + 收藏
│   │   ├── api/                     # Axios 封装 + 接口方法
│   │   │   ├── client.ts            # Axios 实例（baseURL、拦截器）
│   │   │   ├── auth.ts
│   │   │   ├── player.ts
│   │   │   ├── tag.ts
│   │   │   └── share.ts
│   │   ├── views/
│   │   │   ├── LoginView.vue
│   │   │   ├── PlayerListView.vue       # 我的对手列表
│   │   │   ├── PlayerDetailView.vue     # 对手详情（含标签编辑）
│   │   │   ├── PlayerCreateView.vue     # 新建对手
│   │   │   ├── PlayerEditView.vue       # 编辑对手
│   │   │   ├── ShareExploreView.vue     # 共享发现页
│   │   │   └── SettingsView.vue         # 个人设置（预留）
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── AppLayout.vue        # 整体布局（header + 侧栏/底部Tab + router-view）
│   │   │   │   ├── NavSidebar.vue       # 桌面端侧栏
│   │   │   │   └── NavTabbar.vue        # 移动端底部Tab
│   │   │   ├── player/
│   │   │   │   ├── PlayerCard.vue       # 对手卡片
│   │   │   │   ├── PlayerForm.vue       # 创建/编辑表单（共用）
│   │   │   │   ├── PlayerStyleSelect.vue  # 整体风格选择器
│   │   │   │   └── PlayerTagCloud.vue   # 标签云展示 + 编辑
│   │   │   ├── tag/
│   │   │   │   ├── TagBadge.vue         # 单个标签胶囊
│   │   │   │   ├── TagSelector.vue      # 标签多选 + 快速新增
│   │   │   │   └── TagManagePanel.vue   # 标签管理面板（CRUD）
│   │   │   ├── share/
│   │   │   │   ├── SharePlayerCard.vue  # 共享对手卡片（含收藏按钮）
│   │   │   │   └── FavoriteButton.vue   # 收藏/取消收藏
│   │   │   └── common/
│   │   │       ├── AvatarUpload.vue     # 头像上传
│   │   │       ├── ConfirmDialog.vue
│   │   │       └── EmptyState.vue
│   │   ├── styles/
│   │   │   ├── variables.scss           # SCSS 变量（颜色、间距）
│   │   │   ├── global.scss              # 全局样式 + 深色主题
│   │   │   └── tailwind.css             # Tailwind 入口
│   │   └── utils/
│   │       └── index.ts
│   └── public/
│       └── favicon.svg
├── server/                          # 后端 Express + Prisma
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts                  # 预设标签 + 初始 admin 账号
│   └── src/
│       ├── index.ts                 # 入口，Express 启动
│       ├── app.ts                   # Express 配置（中间件、路由挂载）
│       ├── config.ts                # 环境变量读取
│       ├── middleware/
│       │   ├── auth.ts              # JWT 验证中间件
│       │   ├── admin.ts             # admin 角色校验
│       │   └── errorHandler.ts      # 全局错误处理
│       ├── routes/
│       │   ├── auth.routes.ts       # /api/auth/*
│       │   ├── player.routes.ts     # /api/players/*
│       │   ├── tag.routes.ts        # /api/tags/*
│       │   ├── share.routes.ts      # /api/share/*
│       │   └── admin.routes.ts      # /api/admin/*
│       ├── controllers/
│       │   ├── auth.controller.ts
│       │   ├── player.controller.ts
│       │   ├── tag.controller.ts
│       │   ├── share.controller.ts
│       │   └── admin.controller.ts
│       ├── services/
│       │   ├── auth.service.ts
│       │   ├── player.service.ts
│       │   ├── tag.service.ts
│       │   ├── share.service.ts
│       │   └── admin.service.ts
│       └── validators/
│           ├── auth.validator.ts    # Zod schema
│           ├── player.validator.ts
│           ├── tag.validator.ts
│           └── share.validator.ts
├── admin/                           # 后台管理前端（独立 SPA）
│   ├── index.html
│   ├── vite.config.ts
│   ├── src/
│   │   ├── main.ts
│   │   ├── App.vue
│   │   ├── router/index.ts
│   │   ├── api/
│   │   │   ├── client.ts
│   │   │   └── admin.ts
│   │   ├── views/
│   │   │   ├── LoginView.vue        # 管理员登录
│   │   │   ├── DashboardView.vue    # 仪表盘
│   │   │   ├── UserListView.vue     # 账号列表
│   │   │   └── UserCreateView.vue   # 创建账号
│   │   └── components/
│   │       ├── UserTable.vue
│   │       └── UserCreateForm.vue
│   └── public/
└── package.json                     # monorepo 根（workspaces 或 npm scripts）
```

---

## 2. 技术栈确认

| 层 | 技术 | 版本 |
|----|------|------|
| 前端框架 | Vue 3 (Composition API) | ^3.4 |
| 构建 | Vite | ^5 |
| 语言 | TypeScript | ^5.4 |
| 状态 | Pinia | ^2.1 |
| 路由 | Vue Router | ^4 |
| 样式 | Tailwind CSS + SCSS | ^3.4 / sass |
| UI 库 | Naive UI | ^2.38 |
| HTTP | Axios | ^1.6 |
| 后端 | Express | ^4.18 |
| ORM | Prisma | ^5.14 |
| 数据库 | PostgreSQL | 16 |
| 认证 | bcrypt + jsonwebtoken | latest |
| 校验 | Zod | ^3.23 |

---

## 3. 数据库设计

### 3.1 Prisma Schema

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id           String    @id @default(uuid())
  username     String    @unique @db.VarChar(50)
  nickname     String    @db.VarChar(50)
  passwordHash String
  role         String    @default("user") // "admin" | "user"
  status       String    @default("active") // "active" | "disabled"
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  players       Player[]
  tags          Tag[]
  favorites     FavoritePlayer[]

  @@map("users")
}

model Player {
  id         String    @id @default(uuid())
  userId     String
  name       String    @db.VarChar(100)
  avatar     String?   // 头像 URL
  style      String?   // 整体风格: TAG | LAG | ROCK | CALLING_STATION | MANIAC | REGULAR
  note       String?   @db.Text
  isPublic   Boolean   @default(false)
  createdAt  DateTime  @default(now())
  updatedAt  DateTime  @updatedAt

  user       User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  tags       PlayerTag[]
  favoritedBy FavoritePlayer[]

  @@index([userId])
  @@index([isPublic])
  @@map("players")
}

model Tag {
  id       String    @id @default(uuid())
  userId   String?
  name     String    @db.VarChar(100)
  category String    @default("翻后") // "翻前" | "翻后" | "特殊行为"
  isPreset Boolean   @default(false)  // 系统预设标签
  color    String?   // 标签颜色 hex，预设标签有固定颜色
  createdAt DateTime @default(now())

  user     User?        @relation(fields: [userId], references: [id], onDelete: Cascade)
  players  PlayerTag[]

  @@index([userId])
  @@index([isPreset])
  @@map("tags")
}

model PlayerTag {
  playerId String
  tagId    String

  player Player @relation(fields: [playerId], references: [id], onDelete: Cascade)
  tag    Tag    @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([playerId, tagId])
  @@map("player_tags")
}

model FavoritePlayer {
  id        String   @id @default(uuid())
  userId    String
  playerId  String
  createdAt DateTime @default(now())

  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  player Player @relation(fields: [playerId], references: [id], onDelete: Cascade)

  @@unique([userId, playerId]) // 同一用户不能重复收藏同一对手
  @@index([userId])
  @@map("favorite_players")
}
```

### 3.2 预设标签种子数据（`prisma/seed.ts`）

| 名称 | 分类 | 颜色 |
|------|------|------|
| 紧凶 (TAG) | 整体风格 | #3B82F6 |
| 松凶 (LAG) | 整体风格 | #EF4444 |
| 跟注站 | 整体风格 | #F59E0B |
| 岩石 | 整体风格 | #6B7280 |
| 疯狂型 | 整体风格 | #8B5CF6 |
| 常规 | 整体风格 | #10B981 |
| 频繁4-bet诈唬 | 翻前 | #EC4899 |
| 面对3-bet弃牌率极高 | 翻前 | #EC4899 |
| 小对子总是平跟入池 | 翻前 | #EC4899 |
| 持续下注频率70%+ | 翻后 | #14B8A6 |
| 转牌控池 | 翻后 | #14B8A6 |
| 河牌大注必是坚果 | 翻后 | #14B8A6 |
| 输大底后容易上头 | 特殊行为 | #F97316 |
| 对女性玩家过度攻击 | 特殊行为 | #F97316 |
| 定时频繁看手牌 | 特殊行为 | #F97316 |

种子数据 `userId = null, isPreset = true`，所有用户共享。

### 3.3 初始 Admin 账号

种子脚本创建默认管理员：
- 用户名: `admin`
- 密码: 通过环境变量 `ADMIN_INIT_PASSWORD` 指定，bcrypt 哈希后写入

---

## 4. 后端 API 规格

Base URL: `/api`

所有接口（除登录外）需带 `Authorization: Bearer <token>` header。

### 4.1 认证

```
POST /api/auth/login
  Body: { username: string, password: string }
  Response: { token: string, user: { id, username, nickname, role } }

GET /api/auth/me
  Response: { id, username, nickname, role }
```

### 4.2 对手 (Player)

```
GET    /api/players                    # 我的对手列表（分页）
  Query: ?page=1&pageSize=20&style=TAG
  Response: { items: Player[], total: number }

GET    /api/players/:id                # 对手详情（含标签）
  Response: { ...player, tags: Tag[] }

POST   /api/players                    # 创建对手
  Body: { name: string, avatar?: string, style?: string, note?: string, tagIds?: string[] }
  Response: Player

PUT    /api/players/:id                # 更新对手
  Body: { name?, avatar?, style?, note?, isPublic?, tagIds? }
  Response: Player

DELETE /api/players/:id                # 删除对手
  Response: 204

PUT    /api/players/:id/tags           # 为对手设置标签（全量替换）
  Body: { tagIds: string[] }
  Response: { tags: Tag[] }
```

### 4.3 标签 (Tag)

```
GET    /api/tags                       # 我的标签 + 预设标签
  Query: ?category=翻前
  Response: { items: Tag[] }          # 预设标签(userId=null)始终返回

POST   /api/tags                       # 创建自定义标签
  Body: { name: string, category: string, color?: string }
  Response: Tag

PUT    /api/tags/:id                   # 更新自定义标签（预设标签不可改）
  Response: Tag

DELETE /api/tags/:id                   # 删除自定义标签（解除关联）
  Response: 204
```

### 4.4 共享发现

```
GET    /api/share/explore              # 共享对手列表（分页）
  Query: ?page=1&pageSize=20&style=TAG
  Response: { items: PublicPlayer[], total: number }
  Note: 返回 is_public=true 且不属于当前用户的对手，隐藏创建者信息

POST   /api/share/favorite/:playerId   # 收藏对手
  Response: 201 { favoriteId }

DELETE /api/share/favorite/:playerId   # 取消收藏
  Response: 204

GET    /api/share/favorites            # 我收藏的对手列表
  Response: { items: Player[] }
```

### 4.5 后台管理（Admin，仅 role=admin）

```
GET    /api/admin/users                # 账号列表
  Query: ?page=1&pageSize=20
  Response: { items: User[], total: number }

POST   /api/admin/users                # 创建账号
  Body: { username: string, nickname: string, password: string, role?: string }
  Response: User (不含 passwordHash)

PUT    /api/admin/users/:id            # 更新账号
  Body: { nickname?, status?, role? }
  Response: User

POST   /api/admin/users/:id/reset-password  # 重置密码
  Body: { password: string }
  Response: 200
```

---

## 5. 前端路由与页面

### 5.1 主应用路由（`client`）

```
/login                  → LoginView.vue          (未登录重定向)
/                       → PlayerListView.vue      (我的对手列表，默认页)
/players/:id            → PlayerDetailView.vue    (对手详情 + 标签编辑)
/players/new            → PlayerCreateView.vue    (新建对手)
/players/:id/edit       → PlayerEditView.vue      (编辑对手)
/share                  → ShareExploreView.vue    (共享发现页)
/settings               → SettingsView.vue        (个人设置，1期仅占位)
```

路由守卫：未登录时所有页面重定向到 `/login`。

### 5.2 后台管理路由（`admin`）

```
/login                  → LoginView.vue           (管理员登录)
/                       → DashboardView.vue       (仪表盘/首页)
/users                  → UserListView.vue        (账号列表)
/users/new              → UserCreateView.vue      (创建账号)
```

后台管理也需登录态校验（role=admin）。

---

## 6. 组件树总览

```
App.vue
├── LoginView                    (登录页，独立布局)
└── AppLayout                    (登录后主布局)
    ├── NavSidebar (桌面端)      或 NavTabbar (移动端)
    └── <router-view>
        ├── PlayerListView
        │   └── PlayerCard[] (卡片列表)
        ├── PlayerDetailView
        │   ├── AvatarUpload
        │   ├── PlayerStyleSelect
        │   └── PlayerTagCloud
        │       ├── TagBadge[]
        │       └── TagSelector (弹窗)
        │           └── TagManagePanel (新建标签入口)
        ├── PlayerCreateView / PlayerEditView
        │   └── PlayerForm
        │       ├── AvatarUpload
        │       ├── PlayerStyleSelect
        │       └── TagSelector
        ├── ShareExploreView
        │   └── SharePlayerCard[]
        │       └── FavoriteButton
        └── SettingsView (占位)
```

---

## 7. Store 设计（Pinia）

### 7.1 `authStore`

```ts
interface AuthState {
  token: string | null;
  user: { id: string; username: string; nickname: string; role: string } | null;
}
// Actions: login(), logout(), fetchMe(), isAuthenticated (getter)
```

### 7.2 `playerStore`

```ts
interface PlayerState {
  list: Player[];
  current: Player | null;
  total: number;
  loading: boolean;
  filters: { page: number; pageSize: number; style?: string };
}
// Actions: fetchList(), fetchById(), create(), update(), remove(), setTags()
```

### 7.3 `tagStore`

```ts
interface TagState {
  items: Tag[];       // 含预设 + 自定义
  categories: string[]; // ["翻前", "翻后", "特殊行为"]
}
// Actions: fetchAll(), create(), update(), remove()
```

### 7.4 `shareStore`

```ts
interface ShareState {
  exploreList: Player[];
  favorites: Player[];
  exploreTotal: number;
  filters: { page: number; pageSize: number; style?: string };
}
// Actions: fetchExplore(), favorite(), unfavorite(), fetchFavorites()
```

---

## 8. 任务拆解（按执行顺序）

> 每个任务完成后方可进入下一个。标记 `[P]` 为可并行。

### 🏗️ 阶段 0：项目脚手架

| # | 任务 | 产出 | 验证方式 |
|---|------|------|----------|
| 0.1 | Monorepo 根 `package.json` 配置 npm workspaces | 根 package.json | `npm install` 成功 |
| 0.2 | 初始化 `server/` Express + TypeScript 项目 | server/package.json, tsconfig.json | `npm run dev` 启动 |
| 0.3 | 初始化 `client/` Vite + Vue3 + TS 项目 | client 目录 | `npm run dev` 启动 |
| 0.4 | 初始化 `admin/` Vite + Vue3 + TS 项目 | admin 目录 | `npm run dev` 启动 |

### 🗄️ 阶段 1：数据库 + 认证

| # | 任务 | 产出 | 验证方式 |
|---|------|------|----------|
| 1.1 | Prisma Schema 定义（按 §3.1） | prisma/schema.prisma | `npx prisma migrate dev` |
| 1.2 | 种子脚本：预设标签 + admin 账号 | prisma/seed.ts | `npx prisma db seed` |
| 1.3 | `server/src/config.ts` + `server/src/app.ts` 中间件骨架 |  cors/helmet/morgan/errorHandler | 请求返回 JSON |
| 1.4 | `POST /api/auth/login` + `GET /api/auth/me` | auth 模块完整 | curl 测试登录 |
| 1.5 | JWT 中间件 (`middleware/auth.ts` + `middleware/admin.ts`) | 认证守卫 | 未登录返回 401 |
| [P] 1.6 | `client/` Axios 封装 + 登录页面 | api/client.ts, LoginView | 前端登录流程通 |

### 🏷️ 阶段 2：标签系统

| # | 任务 | 产出 | 验证方式 |
|---|------|------|----------|
| 2.1 | `GET/POST/PUT/DELETE /api/tags` | tag 模块完整 | curl/Postman 测试 |
| 2.2 | `tagStore` + `api/tag.ts` | Pinia store | 浏览器 Devtools |
| 2.3 | `TagBadge` 组件 | 标签胶囊渲染 | 视觉正确 |
| 2.4 | `TagSelector` 组件（多选 + 按分类筛选 + 快速新增） | 标签选择器 | 弹窗交互正常 |
| 2.5 | `TagManagePanel` 组件（自定义标签的 CRUD） | 标签管理面板 | 增删改查正常 |

### 👤 阶段 3：对手档案 CRUD

| # | 任务 | 产出 | 验证方式 |
|---|------|------|----------|
| 3.1 | `GET/POST/PUT/DELETE /api/players` + `PUT /api/players/:id/tags` | player 模块完整 | curl 测试 |
| 3.2 | `playerStore` + `api/player.ts` | Pinia store | Devtools |
| 3.3 | `PlayerForm` + `PlayerStyleSelect` 组件 | 表单组件 | 表单校验 + 提交 |
| 3.4 | `PlayerCard` 组件 | 列表卡片 | 标签/风格展示正确 |
| 3.5 | `PlayerListView` 页面 | 对手列表 | 分页 + 空状态 |
| 3.6 | `PlayerDetailView` 页面 | 对手详情 + 标签编辑 | 标签增删生效 |
| 3.7 | `PlayerCreateView` + `PlayerEditView` | 创建/编辑表单页 | CRUD 完整闭环 |
| 3.8 | 整体风格筛选（列表页按风格过滤） | 筛选功能 | 可选下拉筛选 |

### 🔗 阶段 4：对手共享与收藏

| # | 任务 | 产出 | 验证方式 |
|---|------|------|----------|
| 4.1 | `GET /api/share/explore` + `POST /api/share/favorite/:id` + `DELETE` + `GET /api/share/favorites` | share 模块完整 | curl 测试 |
| 4.2 | 对手详情页 "公开/私有" 开关 | is_public 切换 | 数据库字段更新 |
| 4.3 | `shareStore` + `api/share.ts` | Pinia store | Devtools |
| 4.4 | `SharePlayerCard` + `FavoriteButton` 组件 | 共享卡片 + 收藏按钮 | 收藏/取消交互正常 |
| 4.5 | `ShareExploreView` 页面 | 共享发现列表 | 分页 + 收藏状态即时更新 |

### 🖥️ 阶段 5：后台管理

| # | 任务 | 产出 | 验证方式 |
|---|------|------|----------|
| 5.1 | `GET/POST/PUT/DELETE /api/admin/users` | admin 模块完整 | curl 测试 |
| 5.2 | `admin/` 登录页 + Axios 封装 | LoginView | 管理员登录 |
| 5.3 | `UserListView` + `UserTable` 组件 | 账号列表 | 列表 + 禁用/启用 |
| 5.4 | `UserCreateView` + `UserCreateForm` | 创建账号 | 创建并登录验证 |

### 🎨 阶段 6：UI 打磨

| # | 任务 | 产出 | 验证方式 |
|---|------|------|----------|
| 6.1 | 深色主题变量 + 全局样式 | SCSS 变量 + Tailwind 配置 | 全局深色生效 |
| 6.2 | `AppLayout` + `NavSidebar` + `NavTabbar` | 响应式导航 | 移动端/桌面端切换 |
| 6.3 | 各页面空状态、加载态、错误态处理 | 全页面 | 逐个验证 |
| 6.4 | 响应式适配（移动端优先） | 全页面 | 375px 宽度可用 |
| 6.5 | `AvatarUpload` 头像上传（可选，可用首字母回退） | 头像组件 | 上传/回退正常 |

---

## 9. 验收清单

### 9.1 账号系统

- [ ] 无公开注册入口，只能由管理员后台创建账号
- [ ] 用户名 + 密码登录成功，返回 JWT
- [ ] JWT 过期后自动退出，跳转登录页
- [ ] 登录态在页面刷新后保持（token 存 localStorage）
- [ ] 管理员可创建账号、禁用/启用账号、重置密码
- [ ] 管理员后台与主应用分离，管理端仅 admin 角色可访问

### 9.2 对手档案

- [ ] 创建对手：填写姓名（必填）、头像、整体风格、备注
- [ ] 编辑对手：所有字段可修改
- [ ] 删除对手：二次确认后删除，关联的标签和收藏同步清理
- [ ] 对手列表展示所有对手，支持分页
- [ ] 对手列表支持按整体风格筛选
- [ ] 对手详情页展示所有已关联标签

### 9.3 标签系统

- [ ] 预设标签出现在所有用户的标签池中，不可删除/编辑
- [ ] 自定义标签 CRUD 正常
- [ ] 标签按分类（翻前/翻后/特殊行为）分组展示
- [ ] 创建对手时可同时选择标签
- [ ] 对手详情页可直接增删标签

### 9.4 对手共享与收藏

- [ ] 对手详情页有 "公开/私有" 开关
- [ ] 公开的对手出现在共享发现页，浏览者无法看到创建者身份
- [ ] 共享发现页支持分页 + 风格筛选
- [ ] 可收藏共享对手到个人对手库
- [ ] 收藏后对手在我的列表中可见，可独立编辑备注和标签
- [ ] 取消收藏后从我的列表中移除（不影响原作者数据）
- [ ] 不能重复收藏同一对手
- [ ] 原作者删除对手后，收藏该对手的用户列表同步移除

### 9.5 导航与 UI

- [ ] 深色主题全局生效
- [ ] 桌面端：左侧导航栏
- [ ] 移动端：底部 Tab 栏
- [ ] 未登录状态只展示登录页
- [ ] 登录后看到对手库（默认页）、共享发现、设置 三个导航入口
- [ ] 所有 CRUD 操作有成功/失败反馈（Toast/Message）
