/**
 * Class Wallpaper 桌面端 - Electron 主进程
 * 管理系统托盘、设置窗口、Agent 子进程
 */

const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, Notification } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const Store = require('electron-store');

// ========================================
// 持久化配置存储
// ========================================
const store = new Store({
  defaults: {
    apiBaseUrl: 'http://localhost:3000/api',
    agentSecret: 'class-wallpaper-agent-default-secret',
    deviceName: '桌面电脑',
    pollInterval: 60,
    autoStart: false,
    minimizedToTray: true,
  },
});

// ========================================
// 全局变量
// ========================================
let tray = null;
let settingsWindow = null;
let agentProcess = null;
let isRunning = false;

// Agent 输出缓冲区（用于界面显示日志）
const logBuffer = [];
const MAX_LOG_LINES = 500;

// ========================================
// 日志管理
// ========================================
function addLog(level, message) {
  const time = new Date().toLocaleTimeString();
  const entry = `[${time}] [${level}] ${message}`;
  logBuffer.push(entry);
  if (logBuffer.length > MAX_LOG_LINES) {
    logBuffer.shift();
  }
  // 通知渲染进程
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.webContents.send('log-update', entry);
  }
}

// ========================================
// 生成托盘图标（纯代码绘制）
// ========================================
function createTrayIcon() {
  // 16x16 绿色圆形图标
  const canvas = Buffer.alloc(16 * 16 * 4);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x - 7.5, dy = y - 7.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const idx = (y * 16 + x) * 4;
      if (dist < 7) {
        // 绿色圆点
        canvas[idx] = 64;     // R
        canvas[idx + 1] = 194; // G
        canvas[idx + 2] = 58;  // B
        canvas[idx + 3] = 255; // A
      } else {
        canvas[idx] = canvas[idx + 1] = canvas[idx + 2] = canvas[idx + 3] = 0;
      }
    }
  }
  const img = nativeImage.createFromBuffer(canvas, { width: 16, height: 16 });
  // 再生成一个 32x32 的给菜单
  const img32 = img.resize({ width: 32, height: 32 });
  return img32;
}

// ========================================
// 创建系统托盘
// ========================================
function createTray() {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('Class Wallpaper - 壁纸管理');
  updateTrayMenu();
}

function updateTrayMenu() {
  const contextMenu = Menu.buildFromTemplate([
    {
      label: `状态: ${isRunning ? '● 运行中' : '○ 已停止'}`,
      enabled: false,
    },
    { type: 'separator' },
    {
      label: isRunning ? '停止服务' : '启动服务',
      click: () => {
        if (isRunning) {
          stopAgent();
        } else {
          startAgent();
        }
      },
    },
    {
      label: '设置',
      click: () => openSettingsWindow(),
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        stopAgent();
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(contextMenu);

  // 左键单击打开设置
  tray.on('click', () => openSettingsWindow());
}

// ========================================
// 创建设置窗口
// ========================================
function openSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 720,
    height: 600,
    resizable: true,
    title: 'Class Wallpaper 桌面端',
    icon: createTrayIcon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  settingsWindow.loadFile('index.html');

  settingsWindow.on('close', (event) => {
    if (store.get('minimizedToTray')) {
      event.preventDefault();
      settingsWindow.hide();
    }
  });

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

// ========================================
// Agent 子进程管理
// ========================================
function getAgentEnv() {
  const agentDir = path.join(__dirname, '..', 'agent');
  const envPath = path.join(agentDir, '.env');

  // 确保写入最新的配置
  const envContent = [
    `API_BASE_URL=${store.get('apiBaseUrl')}`,
    `AGENT_SECRET=${store.get('agentSecret')}`,
    `DEVICE_NAME=${store.get('deviceName')}`,
    `POLL_INTERVAL=${store.get('pollInterval')}`,
    `LOG_LEVEL=info`,
  ].join('\n');

  fs.writeFileSync(envPath, envContent, 'utf8');

  return {
    ...process.env,
    API_BASE_URL: store.get('apiBaseUrl'),
    AGENT_SECRET: store.get('agentSecret'),
    DEVICE_NAME: store.get('deviceName'),
    POLL_INTERVAL: String(store.get('pollInterval')),
    LOG_LEVEL: 'info',
  };
}

function startAgent() {
  if (agentProcess) {
    addLog('WARN', 'Agent 已在运行中');
    return;
  }

  addLog('INFO', '正在启动壁纸服务...');

  const agentScript = path.join(__dirname, '..', 'agent', 'src', 'index.js');

  if (!fs.existsSync(agentScript)) {
    addLog('ERROR', `找不到 Agent 脚本: ${agentScript}`);
    showNotification('启动失败', '找不到 Agent 脚本，请确保 agent/ 目录完整');
    return;
  }

  agentProcess = spawn('node', [agentScript], {
    env: getAgentEnv(),
    cwd: path.join(__dirname, '..', 'agent'),
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  agentProcess.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean);
    lines.forEach((line) => {
      // 解析日志级别
      const levelMatch = line.match(/\[(INFO|WARN|ERROR|DEBUG)\]/);
      const level = levelMatch ? levelMatch[1] : 'INFO';
      const msg = line.replace(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} \[(INFO|WARN|ERROR|DEBUG)\]:\s*/, '');
      addLog(level, msg);
    });
  });

  agentProcess.stderr.on('data', (data) => {
    addLog('ERROR', data.toString().trim());
  });

  agentProcess.on('close', (code) => {
    addLog('INFO', `壁纸服务已退出 (退出码: ${code})`);
    agentProcess = null;
    isRunning = false;
    updateTrayMenu();
    updateWindowStatus();

    // 如果非正常退出，自动重启
    if (code !== 0) {
      addLog('WARN', '将在 5 秒后自动重启...');
      setTimeout(() => {
        if (!agentProcess) startAgent();
      }, 5000);
    }
  });

  isRunning = true;
  updateTrayMenu();
  addLog('INFO', '壁纸服务已启动');
  showNotification('壁纸服务已启动', '正在后台运行');
}

function stopAgent() {
  if (!agentProcess) {
    addLog('WARN', '壁纸服务未运行');
    return;
  }

  addLog('INFO', '正在停止壁纸服务...');
  agentProcess.kill('SIGTERM');

  // 强制退出
  setTimeout(() => {
    if (agentProcess) {
      agentProcess.kill('SIGKILL');
      agentProcess = null;
    }
  }, 3000);

  isRunning = false;
  updateTrayMenu();
  addLog('INFO', '壁纸服务已停止');
}

function showNotification(title, body) {
  try {
    new Notification({ title, body }).show();
  } catch (_) {
    // 某些 Linux 下可能不支持
  }
}

// ========================================
// IPC 通信处理
// ========================================
function setupIPC() {
  // 获取状态
  ipcMain.handle('get-status', () => ({
    isRunning,
    deviceName: store.get('deviceName'),
    apiBaseUrl: store.get('apiBaseUrl'),
    pollInterval: store.get('pollInterval'),
  }));

  // 获取配置
  ipcMain.handle('get-config', () => ({
    apiBaseUrl: store.get('apiBaseUrl'),
    agentSecret: store.get('agentSecret'),
    deviceName: store.get('deviceName'),
    pollInterval: store.get('pollInterval'),
    autoStart: store.get('autoStart'),
    minimizedToTray: store.get('minimizedToTray'),
  }));

  // 保存配置
  ipcMain.handle('save-config', (_, config) => {
    Object.entries(config).forEach(([key, value]) => {
      store.set(key, value);
    });
    addLog('INFO', '配置已保存');
    return true;
  });

  // 启动服务
  ipcMain.handle('start-agent', () => startAgent());

  // 停止服务
  ipcMain.handle('stop-agent', () => stopAgent());

  // 获取日志
  ipcMain.handle('get-logs', () => logBuffer.slice(-200));

  // 获取日志最后N条
  ipcMain.handle('get-recent-logs', (_, count) => logBuffer.slice(-count));
}

function updateWindowStatus() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.webContents.send('status-update', {
      isRunning,
      deviceName: store.get('deviceName'),
    });
  }
}

// ========================================
// 应用生命周期
// ========================================
app.whenReady().then(() => {
  createTray();
  setupIPC();

  // 开机自启
  if (store.get('autoStart')) {
    app.setLoginItemSettings({ openAtLogin: true });
  }

  // 如果设置了自动启动，直接启动 Agent
  if (store.get('autoStart')) {
    startAgent();
  }

  // 打开设置窗口
  openSettingsWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      openSettingsWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // 不退出，保留托盘图标
});

app.on('before-quit', () => {
  stopAgent();
  if (tray) {
    tray.destroy();
    tray = null;
  }
});
