# Class Wallpaper Agent —— PC 端壁纸自动更换守护进程

> 运行在班级 Windows 电脑上的后台守护进程，自动从服务端拉取配置并更换桌面壁纸。

---

## 📋 功能

- 🔄 **自动更换**：定时轮询后端，获取当前壁纸并自动更换
- 🔐 **安全认证**：与服务端共享密钥，自动获取 JWT Token
- 🔁 **掉线重连**：网络中断时自动重试，指数退避策略
- 📦 **Windows 服务**：可注册为系统服务，开机自启、后台运行
- 📝 **完整日志**：控制台输出 + 文件日志，便于排查问题
- ⚡ **PowerShell 驱动**：使用系统原生 API 更换壁纸，无需额外工具

---

## 🚀 快速开始

### 1. 环境要求

- Windows 7 / 10 / 11
- Node.js >= 20（安装时勾选"Add to PATH"）
- 网络连接到服务端 API

### 2. 安装依赖

```bash
cd agent
npm install
```

> 注意：`node-windows` 依赖仅在 Windows 下可用，安装时如遇编译错误请确保以管理员身份运行。

### 3. 配置

```bash
# 复制配置模板
cp .env.example .env

# 编辑 .env 文件
```

```ini
# 后端 API 地址（必填）
API_BASE_URL=http://your-server.com/api

# Agent 认证密钥（必填，需与服务端 AGENT_SECRET 一致）
AGENT_SECRET=your_agent_secret

# 设备标识（可选，用于区分多台班级电脑）
DEVICE_NAME=classroom-pc-1

# 轮询间隔（秒，默认 60）
POLL_INTERVAL=60

# 日志级别（debug / info / warn / error）
LOG_LEVEL=info
```

### 4. 配置服务端

在服务端的 `.env` 中添加：

```ini
# 与服务端使用相同的密钥
AGENT_SECRET=your_agent_secret
```

### 5. 运行

```bash
# 前台运行（调试用）
npm start

# 或注册为 Windows 服务（生产环境，需管理员权限）
npm run install-service

# 查看服务运行状态
services.msc   # 在服务列表中找到 ClassWallpaperAgent

# 卸载服务
npm run uninstall-service
```

---

## 🏗 项目结构

```
agent/
├── src/
│   ├── index.js          # 入口 —— 启动校验、调度、退出处理
│   ├── api.js            # API 通信 —— 自动认证、Token 管理、重试
│   ├── scheduler.js      # 调度器 —— 轮询、退避、状态管理
│   ├── wallpaper.js      # 壁纸更换 —— 下载 + PowerShell 系统调用
│   └── logger.js         # 日志模块 —— 控制台 + 文件
├── install.js            # Windows 服务安装/卸载脚本
├── .env.example          # 环境变量模板
├── package.json
└── README.md
```

---

## ⚙️ 认证流程

```
Agent 启动
    │
    ▼
读取缓存的 Token 文件 (.token_cache)
    │
    ├── Token 有效 → 直接使用
    │
    └── Token 过期/不存在
            │
            ▼
    POST /api/agent/auth { secret, deviceName }
            │
            ▼
    收到 JWT Token → 缓存到文件 → 用于后续请求
            │
            ▼
    如果请求返回 401 → 自动重新认证 → 重试请求
```

---

## 🔧 故障排除

| 问题 | 原因 | 解决 |
|---|---|---|
| `AGENT_SECRET` 未配置 | .env 缺失或格式错误 | 检查 `.env` 文件 |
| 认证失败 (401) | 密钥与服务端不匹配 | 确保两端 `AGENT_SECRET` 一致 |
| 无法连接后端 | 网络不通或 API 地址错误 | `curl http://your-server.com/api/health` |
| 壁纸未更换 | 权限不足 | 以管理员身份运行或以 System 账号运行服务 |
| 服务安装失败 | 非管理员权限 | 右键"以管理员身份运行"命令提示符 |

---

## 🧪 测试连接

```bash
# 测试后端连通性（在 agent 目录下）
node -e "
  require('dotenv').config();
  const axios = require('axios');
  axios.post(process.env.API_BASE_URL + '/agent/auth', {
    secret: process.env.AGENT_SECRET,
    deviceName: 'test'
  }).then(r => console.log('✅ 认证成功:', r.data))
    .catch(e => console.error('❌ 认证失败:', e.message));
"
```

---

## 📄 日志说明

日志文件位于 `agent/logs/` 目录：

- `agent.log` — 主日志文件（自动轮转，最大 5MB × 3 个文件）
- 控制台同时输出带颜色的日志

日志级别：
- `ERROR` — 错误信息
- `WARN` — 警告信息
- `INFO` — 常规信息
- `DEBUG` — 调试信息（默认不显示，设置 `LOG_LEVEL=debug` 开启）
