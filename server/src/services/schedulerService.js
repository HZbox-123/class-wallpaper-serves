/**
 * Class Wallpaper - 定时调度器
 * 运行在服务端后台，根据切换计划自动选取壁纸
 *
 * 工作流程：
 *   1. 启动时加载所有已启用的计划
 *   2. 每 30 秒轮询检查是否有计划到期触发
 *   3. 触发时随机选取一张已审核壁纸，更新内存中的"当前壁纸"
 *   4. 记录切换日志到数据库
 */

const ScheduleModel = require('../models/scheduleModel');
const WallpaperModel = require('../models/wallpaperModel');
const SwitchLogModel = require('../models/switchLogModel');
const { logger } = require('../utils/logger');

// 检查窗口（秒）：在触发时间前后多少秒内算匹配
const MATCH_WINDOW = 30;

class SchedulerService {
  constructor() {
    /** 当前生效的壁纸对象（内存缓存） */
    this.currentWallpaper = null;

    /** 定时器句柄 */
    this.timer = null;

    /** 最近一次触发记录，防止同一窗口内重复触发 { scheduleId: timestamp } */
    this.lastTriggered = {};

    /** 是否已启动 */
    this.isRunning = false;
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
    logger.info('  检查间隔: 30秒');
    logger.info('========================================');

    // 首次立即执行一次
    this.check();

    // 每隔 30 秒检查一次
    this.timer = setInterval(() => {
      this.check();
    }, 30 * 1000);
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
   * 获取当前壁纸
   * @returns {Object|null}
   */
  getCurrentWallpaper() {
    return this.currentWallpaper;
  }

  /**
   * 执行一次检查 —— 遍历所有启用的计划，判断是否需要触发
   */
  async check() {
    try {
      const schedules = await ScheduleModel.findActive();

      for (const schedule of schedules) {
        const shouldTrigger = this.shouldTrigger(schedule);

        if (shouldTrigger) {
          await this.executeSchedule(schedule);
        }
      }
    } catch (err) {
      logger.error('调度器检查失败', { error: err.message });
    }
  }

  /**
   * 判断某个计划是否需要触发
   * @param {Object} schedule - 计划对象
   * @returns {boolean}
   */
  shouldTrigger(schedule) {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentSecond = now.getSeconds();
    const currentDay = now.getDay(); // 0=周日, 1=周一...

    // 计算当前时间的"秒数"（从 00:00:00 开始）
    const currentSeconds = currentHour * 3600 + currentMinute * 60 + currentSecond;

    switch (schedule.type) {
      case 'daily': {
        // 每天的指定时间触发
        const [h, m, s = 0] = schedule.time.split(':').map(Number);
        const targetSeconds = h * 3600 + m * 60 + s;

        return Math.abs(currentSeconds - targetSeconds) <= MATCH_WINDOW;
      }

      case 'weekly': {
        // 每周的指定天 + 时间触发
        if (currentDay !== schedule.week_day) return false;
        const [h, m, s = 0] = schedule.time.split(':').map(Number);
        const targetSeconds = h * 3600 + m * 60 + s;

        return Math.abs(currentSeconds - targetSeconds) <= MATCH_WINDOW;
      }

      case 'interval': {
        // 每隔 N 分钟触发一次
        if (!schedule.interval_minutes) return false;

        const lastRun = schedule.last_run_at
          ? new Date(schedule.last_run_at).getTime()
          : 0;

        const intervalMs = schedule.interval_minutes * 60 * 1000;

        return (now.getTime() - lastRun) >= intervalMs;
      }

      default:
        return false;
    }
  }

  /**
   * 执行调度：选取壁纸、更新当前壁纸、写入日志
   * @param {Object} schedule - 计划对象
   */
  async executeSchedule(schedule) {
    // 防止同一秒内重复触发
    const now = Date.now();
    const lastTrigger = this.lastTriggered[schedule.id] || 0;
    if (now - lastTrigger < 5000) {
      // 5 秒内不重复触发同一个计划
      return;
    }
    this.lastTriggered[schedule.id] = now;

    try {
      // 随机选取已审核壁纸（可选按分类筛选）
      const wallpapers = await WallpaperModel.findRandom(
        1,
        schedule.category_id || null,
      );

      if (wallpapers.length === 0) {
        logger.warn(`调度计划 "${schedule.name}" 无可用的已审核壁纸`);
        return;
      }

      const wallpaper = wallpapers[0];

      // 更新内存中的当前壁纸
      this.currentWallpaper = wallpaper;

      // 记录切换日志
      await SwitchLogModel.create({
        wallpaperId: wallpaper.id,
        scheduleId: schedule.id,
        deviceName: `server-scheduler:${schedule.name}`,
        result: 'success',
      });

      // 更新计划的 last_run_at
      await ScheduleModel.update(schedule.id, {
        lastRunAt: new Date(),
      });

      logger.info(
        `[调度] 计划 "${schedule.name}" 触发 -> 壁纸 "${wallpaper.title}" (ID: ${wallpaper.id})`,
      );
    } catch (err) {
      logger.error(`调度计划 "${schedule.name}" 执行失败`, { error: err.message });

      // 记录失败的日志
      await SwitchLogModel.create({
        wallpaperId: 0,
        scheduleId: schedule.id,
        deviceName: `server-scheduler:${schedule.name}`,
        result: 'failed',
        errorMessage: err.message,
      });
    }
  }
}

// 导出单例
module.exports = new SchedulerService();
