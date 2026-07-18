# Class Wallpaper —— 班级自动壁纸管理系统

> 班级电脑壁纸自动轮播系统 —— 管理员上传壁纸，学生投稿，定时自动切换班级电脑桌面壁纸。

---

## 📋 项目概述

Class Wallpaper 是一个全栈 Web 应用 + PC 守护进程项目，用于班级场景下壁纸的统一管理、定时轮播与自动更换。

### 核心功能

| 功能 | 说明 |
|---|---|
| 🖼 **壁纸管理** | 上传至腾讯云 COS、壁纸 CRUD、分类管理、学生投稿审核 |
| ⏰ **定时切换** | 支持每日/每周/间隔三种类型，由服务端调度器自动执行 |
| 💻 **PC 守护进程** | Windows 服务，后台静默运行，自动拉取壁纸并更换桌面 |
| 👥 **用户系统** | JWT 认证，超级管理员（班主任）与学生两种角色 |

---

## 🏗 项目架构

```
class-wallpaper/
├── server/          # 后端 API 服务（Express + MySQL + COS + 调度器）
├── client/          # 前端管理后台（Vue3 + Vite + Element Plus）
├── agent/           # PC 端守护进程（Node.js + PowerShell）
└── README.md
```

### 技术栈

| 层次 | 技术 |
|---|---|
| **后端运行时** | Node.js 20 + Express |
| **数据库** | MySQL 8.0（5 张表：users, categories, wallpapers, schedules, switch_logs） |
| **对象存储** | 腾讯云 COS |
| **部署** | 腾讯云 SCF（Web Function）+ API Gateway |
| **前端** | Vue3 + Vite + Pinia + Vue Router + Element Plus |
| **PC 端** | Node.js 守护进程 + PowerShell 系统 API 更换壁纸 |
| **测试** | Jest + Supertest（单元测试 + API 集成测试） |

---

## 🚀 快速开始

### 环境要求

- Node.js >= 20
- MySQL >= 8.0
- npm >= 9

### 1. 安装依赖

```bash
# 后端
cd server && npm install

# 前端
cd ../client && npm install

# 守护进程（在班级电脑上）
cd ../agent && npm install
```

### 2. 配置环境变量

```bash
# 每个模块都有 .env.example，复制为 .env 并填入配置
cp server/.env.example server/.env
cp client/.env.example client/.env
cp agent/.env.example agent/.env
```

**关键配置项：**

| 配置 | 说明 |
|---|---|
| `DB_*` | MySQL 数据库连接信息 |
| `JWT_SECRET` | JWT 签名密钥（生产环境用强密码） |
| `COS_*` | 腾讯云对象存储密钥 |
| `AGENT_SECRET` | 守护进程与服务端共享的认证密钥 |
| `VITE_API_BASE_URL` | 前端请求的后端地址 |

### 3. 初始化数据库

```bash
cd server
npm run db:init
# 自动创建 5 张表 + 默认管理员（admin / admin123）
```

### 4. 启动开发服务

```bash
# 终端 1：后端（端口 3000）
cd server && npm run dev

# 终端 2：前端（端口 5173）
cd client && npm run dev

# 终端 3：守护进程（测试用）
cd agent && npm start
```

### 5. 运行测试

```bash
cd server
npm test
```

---

## 📁 项目结构

### server/ —— 后端（35 个源文件）

```
server/
├── src/
│   ├── config/           # 配置 + 数据库连接 + 建表脚本
│   ├── controllers/      # 5 个控制器（auth/user/category/wallpaper/schedule）
│   ├── middleware/        # JWT 认证、日志、异常处理、multer 上传
│   ├── models/           # 5 个数据模型（user/category/wallpaper/schedule/switchLog）
│   ├── routes/           # 7 个路由模块
│   ├── services/         # 7 个业务服务（含 COS 上传 + 定时调度器）
│   ├── utils/            # 日志（winston）+ 统一响应格式
│   └── app.js            # Express 入口
├── tests/                # 单元测试 + API 集成测试
├── DEPLOY.md             # 腾讯云 SCF 部署文档
├── scf_bootstrap         # SCF 启动脚本
└── package.json
```

### client/ —— 前端（9 个页面 + 布局 + API + 工具）

```
client/src/
├── api/                  # 5 个 API 模块（user/wallpaper/category/schedule/log）
├── layouts/              # 后台管理布局（侧边栏 + 顶栏）
├── router/               # 路由配置 + 鉴权守卫
├── stores/               # Pinia 状态管理（user）
├── utils/                # Axios 封装（Token 注入 + 401 处理）
└── views/                # 9 个页面组件
    ├── Login.vue         # 登录
    ├── Dashboard.vue     # 控制台（统计卡片 + 趋势图）
    ├── WallpaperList.vue # 壁纸管理（上传/审核/筛选）
    ├── CategoryList.vue  # 分类管理（CRUD 对话框）
    ├── ScheduleList.vue  # 切换计划（三种类型动态表单）
    ├── SwitchLogs.vue    # 切换记录（统计 + 筛选）
    ├── UserList.vue      # 用户管理（管理员）
    ├── Profile.vue       # 个人中心
    └── NotFound.vue      # 404
```

### agent/ —— PC 守护进程

```
agent/
├── src/
│   ├── index.js          # 入口（启动校验 + 自动认证）
│   ├── api.js            # API 通信（自动 Token 管理 + 退避重试）
│   ├── scheduler.js      # 调度器（轮询 + 指数退避 + 状态统计）
│   ├── wallpaper.js      # 壁纸更换器（下载 + PowerShell 调用）
│   └── logger.js         # 日志（控制台 + 文件）
├── install.js            # Windows 服务安装/卸载
├── .env.example
└── package.json
```

---

## 📊 API 接口一览（共 20 个）

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| `POST` | `/api/auth/register` | 公开 | 学生注册 |
| `POST` | `/api/auth/login` | 公开 | 登录获取 Token |
| `GET` | `/api/auth/userinfo` | 需登录 | 当前用户信息 |
| `GET` | `/api/users` | 管理员 | 用户列表（分页） |
| `POST` | `/api/users` | 管理员 | 创建用户 |
| `PUT` | `/api/users/:id` | 管理员 | 更新用户 |
| `DELETE` | `/api/users/:id` | 管理员 | 删除用户（保护 super admin） |
| `GET` | `/api/categories` | 需登录 | 全部分类 |
| `POST` | `/api/categories` | 管理员 | 创建分类 |
| `PUT` | `/api/categories/:id` | 管理员 | 更新分类 |
| `DELETE` | `/api/categories/:id` | 管理员 | 删除分类（有壁纸时禁止） |
| `GET` | `/api/wallpapers` | 需登录 | 壁纸列表（管理员看全部，学生看自己） |
| `GET` | `/api/wallpapers/stats` | 管理员 | 壁纸统计数据 |
| `GET` | `/api/wallpapers/:id` | 需登录 | 壁纸详情 |
| `POST` | `/api/wallpapers` | 需登录 | 上传壁纸（学生投稿待审，管理员直接通过） |
| `PUT` | `/api/wallpapers/:id` | 需登录 | 更新壁纸 |
| `PATCH` | `/api/wallpapers/:id/review` | 管理员 | 审核壁纸 |
| `DELETE` | `/api/wallpapers/:id` | 需登录 | 删除壁纸（联动删除 COS） |
| `GET` | `/api/schedules` | 管理员 | 计划列表 |
| `POST` | `/api/schedules` | 管理员 | 创建切换计划 |
| `PUT` | `/api/schedules/:id` | 管理员 | 更新计划 |
| `DELETE` | `/api/schedules/:id` | 管理员 | 删除计划 |
| `GET` | `/api/logs` | 管理员 | 切换记录列表 |
| `GET` | `/api/logs/stats` | 管理员 | 切换统计数据 |
| `POST` | `/api/agent/auth` | Agent | 守护进程认证 |
| `GET` | `/api/agent/wallpaper/current` | Agent | 获取当前壁纸 |
| `POST` | `/api/agent/wallpaper/switch-result` | Agent | 上报切换结果 |

---

## 🧪 测试

```bash
cd server
npm test                  # 运行全部测试
npm run test -- --watch   # 监听模式
npm run test -- --coverage # 带覆盖率报告
```

测试覆盖：
- **单元测试**：AuthService（注册/登录/权限验证）、Response 工具（success/fail/paginated）、ErrorHandler（各类异常的响应格式）
- **集成测试**：Auth API（注册/登录/Token 鉴权/角色验证）

---

## 📦 部署

### 后端（腾讯云 SCF）

```bash
cd server
# 1. 安装依赖
npm install --production
# 2. 上传 server/ 目录到 SCF Web Function
# 3. 在 SCF 环境变量中配置所有参数
# 4. 通过 API Gateway 绑定自定义域名
```

详细部署说明 → [server/DEPLOY.md](server/DEPLOY.md)

### 前端（静态部署）

```bash
cd client
npm run build
# 将 dist/ 目录部署到 CDN / COS 静态网站 / Nginx
```

### PC 守护进程

```bash
cd agent
# 1. 配置 .env
# 2. 测试运行
npm start
# 3. 安装为 Windows 服务（管理员权限）
npm run install-service
```

---

## 📄 许可

MIT License
