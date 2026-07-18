/**
 * Class Wallpaper 桌面端 - 预加载脚本
 * 安全桥接主进程和渲染进程
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // 获取状态
  getStatus: () => ipcRenderer.invoke('get-status'),

  // 启动/停止 Agent
  startAgent: () => ipcRenderer.invoke('start-agent'),
  stopAgent: () => ipcRenderer.invoke('stop-agent'),

  // 保存/读取配置
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),

  // 打开设置
  openSettings: () => ipcRenderer.invoke('open-settings'),

  // 监听状态更新
  onStatusUpdate: (callback) => {
    ipcRenderer.on('status-update', (_event, data) => callback(data));
  },
  onLog: (callback) => {
    ipcRenderer.on('agent-log', (_event, data) => callback(data));
  },

  // 手动切换壁纸
  switchNow: () => ipcRenderer.invoke('switch-now'),

  // 退出
  quit: () => ipcRenderer.invoke('quit-app'),

  // 最小化到托盘
  minimizeToTray: () => ipcRenderer.invoke('minimize-to-tray'),
});
