# Class Wallpaper —— 后端部署文档

> 部署方式：腾讯云 SCF（Web Function）+ API Gateway + MySQL + COS

---

## 目录

1. [前置准备](#1-前置准备)
2. [云数据库 MySQL 配置](#2-云数据库-mysql-配置)
3. [对象存储 COS 配置](#3-对象存储-cos-配置)
4. [SCF 云函数部署](#4-scf-云函数部署)
5. [API Gateway 配置](#5-api-gateway-配置)
6. [本地开发环境](#6-本地开发环境)
7. [常见问题](#7-常见问题)

---

## 1. 前置准备

在腾讯云控制台开通以下服务：

| 服务 | 用途 | 最低配置 |
|---|---|---|
| 云数据库 MySQL | 持久化存储 | 2核4GB / 50GB SSD |
| 对象存储 COS | 壁纸图片存储 | 按量计费 |
| SCF 云函数 | 运行 Express 应用 | 256MB 内存 / 预置并发 |
| API Gateway | HTTP 入口 | 共享实例 |

---

## 2. 云数据库 MySQL 配置

### 2.1 创建数据库实例

1. 进入 [MySQL 控制台](https://console.cloud.tencent.com/cdb)
2. 点击「新建」→ 选择版本 MySQL 8.0
3. 配置：2核4GB / 50GB（开发环境可更低）
4. 设置 root 密码并记录
5. 创建完成后，在「实例详情」获取 **内网地址**

### 2.2 创建数据库和表

**方式一：命令行（推荐）**

```bash
# 安装 MySQL 客户端
apt install mysql-client

# 连接数据库
mysql -h your-mysql-inner-ip -u root -p

# 创建数据库
CREATE DATABASE class_wallpaper CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 使用数据库
USE class_wallpaper;

# 执行建表脚本（从项目复制 SQL）
source server/src/config/db.init.sql;

# 或者直接运行项目初始化脚本（需要本地 Node.js）
cd server
cp .env.example .env
# 编辑 .env，将 DB_HOST 设为 MySQL 内网地址
npm run db:init
```

**方式二：SCF 启动时自动初始化**

SCF 函数在首次冷启动时，会自动执行数据库迁移（后续版本支持）。

### 2.3 数据库安全组

在 MySQL 安全组中放行 SCF 所在 VPC 的内网访问：

```
来源: 172.16.0.0/12  (SCF 默认 VPC 网段)
协议: TCP
端口: 3306
```

---

## 3. 对象存储 COS 配置

### 3.1 创建存储桶

1. 进入 [COS 控制台](https://console.cloud.tencent.com/cos5)
2. 点击「创建存储桶」
   - **名称**: `class-wallpaper-{appid}`（全局唯一）
   - **所属地域**: 与 SCF 同地域（推荐 `ap-guangzhou`）
   - **访问权限**: `私有读写`（通过 API 上传/下载）

### 3.2 获取密钥

在 [访问管理](https://console.cloud.tencent.com/cam/capi) 获取：

```
SecretId:    AKIDxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SecretKey:   xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 3.3 配置 CORS（可选，前端直接访问时）

```json
{
  "Origin": ["https://your-frontend-domain.com"],
  "AllowedMethods": ["GET"],
  "AllowedHeaders": ["*"],
  "ExposeHeaders": [],
  "MaxAgeSeconds": 3600
}
```

### 3.4 关闭 CDN 加速（内网访问更快）

在 COS 控制台 → 存储桶 → 域名管理 → 关闭默认 CDN 加速，使用 **内网地址** (cos.${region}.myqcloud.com) 加速 SCF → COS 通信。

---

## 4. SCF 云函数部署

### 4.1 创建函数

1. 进入 [SCF 控制台](https://console.cloud.tencent.com/scf)
2. 点击「新建」→ 选择 **Web 函数**
3. **运行环境**: Node.js 20
4. **部署方式**: 本地上传 ZIP

### 4.2 打包项目

```bash
# 在本地项目目录
cd server

# 安装生产依赖
rm -rf node_modules
npm install --production

# 打包（排除 node_modules 中的 .bin 等无用文件）
zip -r deploy.zip . -x "node_modules/.bin/*" "tests/*" "logs/*"
```

### 4.3 上传并配置

1. 在 SCF 控制台上传 `deploy.zip`
2. **执行方法**: `index.main_handler`（使用 Web 函数时填 `scf_bootstrap`）
3. **启动文件**: `scf_bootstrap`（已有，无需修改）

### 4.4 环境变量配置

在 SCF 函数配置中添加环境变量（不要使用 .env 文件）：

| 变量 | 值 | 说明 |
|---|---|---|
| `NODE_ENV` | `production` | 生产环境 |
| `DB_HOST` | `10.x.x.x` | MySQL 内网地址 |
| `DB_PORT` | `3306` | MySQL 端口 |
| `DB_USER` | `root` | 数据库用户 |
| `DB_PASSWORD` | `your-password` | 数据库密码 |
| `DB_NAME` | `class_wallpaper` | 数据库名 |
| `JWT_SECRET` | `请生成随机字符串` | JWT 签名密钥 |
| `COS_SECRET_ID` | `AKIDxxxxx` | COS SecretId |
| `COS_SECRET_KEY` | `xxxxx` | COS SecretKey |
| `COS_BUCKET` | `class-wallpaper-xxx` | COS 存储桶名 |
| `COS_REGION` | `ap-guangzhou` | COS 地域 |
| `AGENT_SECRET` | `请生成随机字符串` | Agent 认证密钥 |

### 4.5 配置 VPC

1. 在函数配置 → VPC 设置 → 启用
2. 选择 MySQL 所在的 VPC 和子网
3. 保存后函数即可**内网访问** MySQL

### 4.6 预置并发（可选）

为避免冷启动延迟，可配置 1 个预置并发实例：

函数配置 → 预置并发 → 设置 `1` 个实例

---

## 5. API Gateway 配置

### 5.1 创建 API 服务

SCF Web 函数会自动创建 API Gateway 服务。也可以手动配置：

1. 进入 [API Gateway 控制台](https://console.cloud.tencent.com/apigateway)
2. 找到 SCF 自动创建的服务 → 编辑配置
3. **协议**: HTTP + HTTPS
4. **路径**: `/` → 指向 SCF 函数

### 5.2 绑定自定义域名

1. API Gateway → 服务 → 自定义域名
2. 添加域名：`api.your-school.com`
3. 配置 HTTPS 证书
4. 在 DNS 解析中添加 CNAME 指向 API Gateway 默认域名

### 5.3 配置 CORS

API Gateway → 服务 → 基础配置 → CORS：

```
Access-Control-Allow-Origin: https://admin.your-school.com
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
```

### 5.4 最终访问地址

```
https://api.your-school.com/api/health   ← 健康检查
https://api.your-school.com/api/auth/login
https://api.your-school.com/api/wallpapers
...
```

---

## 6. 本地开发环境

### 6.1 环境要求

- Node.js >= 20
- MySQL >= 8.0（本地安装或 Docker）
- npm >= 9

### 6.2 快速启动

```bash
# 1. 配置
cd server
cp .env.example .env
# 编辑 .env，填入本地数据库连接信息

# 2. 安装依赖
npm install

# 3. 初始化数据库
npm run db:init
# 自动创建数据库、表、默认管理员（admin / admin123）

# 4. 启动开发服务（热重载）
npm run dev
# 访问 http://localhost:3000/api/health

# 5. 前端启动（另一个终端）
cd client
npm install
npm run dev
# 访问 http://localhost:5173
```

### 6.3 运行测试

```bash
cd server
npm test

# 带覆盖率报告
npm test -- --coverage
```

---

## 7. 常见问题

### Q: MySQL 连接超时
确保 SCF 函数与 MySQL 在同一 VPC 中，且安全组放行了 3306 端口。

### Q: COS 上传失败
检查 SecretId / SecretKey 是否正确，存储桶是否存在。

### Q: 冷启动延迟
配置预置并发 1 个实例，可减少冷启动时间。

### Q: Agent 无法认证
检查服务端 `AGENT_SECRET` 和 Agent 端的 `AGENT_SECRET` 是否一致。

### Q: 文件上传大小限制
SCF 默认限制 6MB，如需上传更大文件，可在 SCF 函数配置中提高 `APIGW_MAX_HTTP_BODY_SIZE`。
