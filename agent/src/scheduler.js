/**
 * Class Wallpaper Agent - 定时调度器
 * 周期性轮询后端获取当前壁纸，需要更换时执行
 * 内置退避重试、健康检查、状态管理
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { logger } = require('./logger');
const api = require('./api');
const { setWallpaper } = require('./wallpaper');

// 默认轮询间隔（毫秒）
const DEFAULT_POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL, 10) || 60;

class Scheduler {
  constructor() {
    this.timer = null;
    this.isRunning = false;

    /** 当前壁纸 ID，用于检测变化 */
    this.currentWallpaperId = null;

    /** 连续失败次数，用于退避 */
    this.consecutiveFailures = 0;

    /** 当前退避间隔（毫秒） */
    this.backoffInterval = DEFAULT_POLL_INTERVAL * 1000;

    /** 状态 */
    this.lastCheckTime = null;
    this.lastSuccessTime = null;
    this.totalChecks = 0;
    this.totalSwitches = 0;

    // 从环境变量读轮询间隔
    this.baseInterval = DEFAULT_POLL_INTERVAL * 1000;
  }

  /**
   * 启动调度器
   */
  start() {
    if (this.isRunning) {
      logger.warn('调度器已在运行中');
      return;
    }

    this.isRunning = true;
    logger.info('========================================');
    logger.info('  壁纸调度器已启动');
    logger.info(`  轮询间隔: ${DEFAULT_POLL_INTERVAL} 秒`);
    logger.info(`  设备名称: ${process.env.DEVICE_NAME || '未设置'}`);
    logger.info('========================================');

    // 首次立即执行
    this.poll();

    // 定时轮询
    this.timer = setInterval(() => {
      this.poll();
    }, this.baseInterval);
  }

  /**
   * 停止调度器
   */
  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
    logger.info('壁纸调度器已停止');
  }

  /**
   * 获取状态信息
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      currentWallpaperId: this.currentWallpaperId,
      consecutiveFailures: this.consecutiveFailures,
      lastCheckTime: this.lastCheckTime,
      lastSuccessTime: this.lastSuccessTime,
      totalChecks: this.totalChecks,
      totalSwitches: this.totalSwitches,
      backoffInterval: this.backoffInterval,
    };
  }

  /**
   * 执行一次轮询检查
   */
  async poll() {
    if (!this.isRunning) return;

    this.totalChecks++;
    this.lastCheckTime = new Date().toISOString();

    try {
      logger.debug('正在检查壁纸更新...');

      const wallpaper = await api.fetchCurrentWallpaper();

      if (!wallpaper) {
        logger.debug('当前无可用壁纸');
        this.handleFailure('无可用壁纸');
        return;
      }

      // 壁纸未变化
      if (wallpaper.id === this.currentWallpaperId) {
        this.consecutiveFailures = 0;
        this.backoffInterval = this.baseInterval;
        logger.debug(`壁纸未变化 (ID: ${wallpaper.id})`);
        return;
      }

      // 检测到新壁纸，执行切换
      logger.info(`检测到新壁纸: "${wallpaper.title || wallpaper.id}" (ID: ${wallpaper.id})`);
      await this.applyWallpaper(wallpaper);

    } catch (err) {
      this.handleFailure(err.message);
    }
  }

  /**
   * 执行壁纸切换
   * @param {Object} wallpaper
   */
  async applyWallpaper(wallpaper) {
    try {
      // 下载并更换壁纸
      const result = await setWallpaper(wallpaper.file_url);

      // 上报切换结果
      await api.reportSwitchResult({
        wallpaperId: wallpaper.id,
        result: result.success ? 'success' : 'failed',
        errorMessage: result.error || null,
      });

      if (result.success) {
        // 记录当前壁纸 ID
        this.currentWallpaperId = wallpaper.id;
        this.totalSwitches++;
        this.consecutiveFailures = 0;
        this.backoffInterval = this.baseInterval;
        this.lastSuccessTime = new Date().toISOString();

        logger.info(`✅ 壁纸已更新: "${wallpaper.title || wallpaper.id}"`);
      } else {
        this.handleFailure(`壁纸更换失败: ${result.error}`);
      }
    } catch (err) {
      this.handleFailure(`壁纸切换异常: ${err.message}`);
    }
  }

  /**
   * 处理失败（退避策略）
   * @param {string} reason
   */
  handleFailure(reason) {
    this.consecutiveFailures++;

    // 退避策略：每次失败增加间隔，最大 30 分钟
    const maxBackoff = 30 * 60 * 1000; // 30 分钟
    this.backoffInterval = Math.min(
      this.baseInterval * Math.pow(2, this.consecutiveFailures),
      maxBackoff,
    );

    if (this.consecutiveFailures >= 5) {
      logger.error(`连续失败 ${this.consecutiveFailures} 次: ${reason}`);
    } else {
      logger.warn(`检查失败: ${reason}`);
    }

    // 如果连续失败太多，动态调整轮询间隔
    if (this.consecutiveFailures > 3) {
      logger.info(`启用退避策略，下次检查间隔: ${Math.round(this.backoffInterval / 1000)} 秒`);

      // 重启定时器以应用新的间隔
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = setInterval(() => {
          this.poll();
        }, this.backoffInterval);
      }
    }
  }
}

module.exports = Scheduler;
