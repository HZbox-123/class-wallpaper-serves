/**
 * Class Wallpaper 桌面端 - 渲染进程
 * 处理 UI 交互，通过 preload.js 与主进程通信
 */

// ====== 标签切换 ======
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// ====== 标题栏按钮 ======
document.getElementById('btnMinimize').addEventListener('click', () => {
  window.electronAPI.minimizeToTray();
});
document.getElementById('btnClose').addEventListener('click', () => {
  window.electronAPI.quit();
});

// ====== 状态更新 ======
window.electronAPI.onStatusUpdate((data) => {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  const card = document.getElementById('statusCard');

  if (data.running) {
    dot.className = 'status-indicator status-indicator--running';
    text.textContent = '运行中';
    card.className = 'status-card status-card--running';
    document.getElementById('btnStart').textContent = '停止守护进程';
    document.getElementById('btnStart').className = 'btn btn-danger';
  } else {
    dot.className = 'status-indicator status-indicator--stopped';
    text.textContent = '已停止';
    card.className = 'status-card';
    document.getElementById('btnStart').textContent = '启动守护进程';
    document.getElementById('btnStart').className = 'btn btn-primary';
  }

  document.getElementById('wallpaperText').textContent = data.currentWallpaper || '-';
  document.getElementById('switchCount').textContent = data.switchCount || 0;
  document.getElementById('statusBarText').textContent = data.lastLog || '就绪';
});

// ====== 服务器状态 ======
window.electronAPI.onLog((data) => {
  // 添加到日志
  const container = document.getElementById('logContainer');
  const empty = container.querySelector('.log-empty');
  if (empty) empty.remove();

  const line = document.createElement('div');
  line.className = 'log-line';
  line.textContent = data;
  container.appendChild(line);
  container.scrollTop = container.scrollHeight;
});

// ====== 启动/停止 ======
document.getElementById('btnStart').addEventListener('click', () => {
  const btn = document.getElementById('btnStart');
  if (btn.textContent.includes('启动')) {
    window.electronAPI.startAgent();
  } else {
    window.electronAPI.stopAgent();
  }
});

// ====== 立即切换 ======
document.getElementById('btnSwitchNow').addEventListener('click', () => {
  window.electronAPI.switchNow();
});

// ====== 加载配置 ======
async function loadConfig() {
  const config = await window.electronAPI.getConfig();
  if (config) {
    document.getElementById('inputApiUrl').value = config.apiUrl || '';
    document.getElementById('inputSecret').value = config.secret || '';
    document.getElementById('inputDeviceName').value = config.deviceName || '';
    document.getElementById('inputInterval').value = config.interval || 60;
    document.getElementById('inputAutoStart').checked = config.autoStart || false;
  }
}

// ====== 保存配置 ======
document.getElementById('btnSaveSettings').addEventListener('click', async () => {
  const config = {
    apiUrl: document.getElementById('inputApiUrl').value.trim(),
    secret: document.getElementById('inputSecret').value.trim(),
    deviceName: document.getElementById('inputDeviceName').value.trim(),
    interval: parseInt(document.getElementById('inputInterval').value) || 60,
    autoStart: document.getElementById('inputAutoStart').checked,
  };

  await window.electronAPI.saveConfig(config);
  alert('设置已保存');
});

// ====== 清空日志 ======
document.getElementById('btnClearLogs').addEventListener('click', () => {
  document.getElementById('logContainer').innerHTML =
    '<div class="log-empty">日志已清空</div>';
});

// ====== 加载状态 ======
async function loadStatus() {
  const status = await window.electronAPI.getStatus();
  if (status) {
    // 触发状态更新
    window.electronAPI.onStatusUpdate({
      running: status.running,
      currentWallpaper: status.currentWallpaper,
      switchCount: status.switchCount,
      lastLog: status.lastLog,
    });
  }
}

// 初始化
loadConfig();
loadStatus();
