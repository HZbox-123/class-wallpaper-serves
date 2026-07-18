/**
 * Class Wallpaper Agent - 守护进程入口
 *
 * 功能：
 *   1. 启动时自动认证后端
 *   2. 定时轮询获取当前壁纸并更换
 *   3. 支持退避重连、缓存 Token
 *   4. 支持 pm2 / node-windows 部署
 *
 * 启动方式：
 *   npm start            # 前台运行
 *   npm run install-service  # 安装为 Windows 服务
 *   npm run uninstall-service # 卸载 Windows 服务
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { logger } = require('./logger');
const api = require('./api');
const Scheduler = require('./scheduler');

// =========================================
// 启动前检查
// =========================================
function validateConfig() {
  const required = ['API_BASE_URL', 'AGENT_SECRET'];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    logger.error(`缺少必要配置项: ${missing.join(', ')}`);
    logger.error('请检查 .env 文件或环境变量');
    return false;
  }

  return true;
}

// =========================================
// 显示启动 Banner
// =========================================
function printBanner() {
  logger.info('╔══════════════════════════════════════╗');
  logger.info('║     Class Wallpaper Agent            ║');
  logger.info('║     班级壁纸自动更换 · 守护进程      ║');
  logger.info('╚══════════════════════════════════════╝');
  logger.info(`  API 地址:     ${process.env.API_BASE_URL}`);
  logger.info(`  设备名称:     ${process.env.DEVICE_NAME || '未设置'}`);
  logger.info(`  轮询间隔:     ${process.env.POLL_INTERVAL || 60} 秒`);
}

// =========================================
// 进程退出处理
// =========================================
function setupProcessHandlers(scheduler) {
  const cleanup = (signal) => {
    logger.info(`收到 ${signal} 信号，正在关闭守护进程...`);
    scheduler.stop();
    process.exit(0);
  };

  process.on('SIGINT', () => cleanup('SIGINT'));
  process.on('SIGTERM', () => cleanup('SIGTERM'));

  process.on('uncaughtException', (err) => {
    logger.error('未捕获的异常', { error: err.message, stack: err.stack });
  });

  process.on('unhandledRejection', (reason) => {
    logger.error('未处理的 Promise 拒绝', { reason: String(reason) });
  });
}

// =========================================
// 主函数
// =========================================
async function main() {
  printBanner();

  // 配置校验
  if (!validateConfig()) {
    process.exit(1);
  }

  // 启动前先认证
  logger.info('正在连接后端服务...');
  const authOk = await api.authenticate();

  if (!authOk) {
    logger.error('无法完成认证，守护进程启动失败');
    logger.error('请检查:');
    logger.error('  1. 后端服务是否已启动');
    logger.error(`  2. API_BASE_URL 配置是否正确: ${process.env.API_BASE_URL}`);
    logger.error('  3. AGENT_SECRET 是否与服务端一致');
    process.exit(1);
  }

  // 启动调度器
  const scheduler = new Scheduler();
  scheduler.start();

  // 注册退出处理
  setupProcessHandlers(scheduler);

  // 定时输出状态（每 30 分钟）
  setInterval(() => {
    const status = scheduler.getStatus();
    logger.info(
      `[状态] 检查:${status.totalChecks}次 | 切换:${status.totalSwitches}次 | ` +
      `当前壁纸:${status.currentWallpaperId || '无'} | ` +
      `失败:${status.consecutiveFailures}次`,
    );
  }, 30 * 60 * 1000);
}

main();
