/**
 * Class Wallpaper - 切换计划业务逻辑
 */

const ScheduleModel = require('../models/scheduleModel');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');

// 切换类型枚举校验
const VALID_TYPES = ['daily', 'weekly', 'interval'];

const ScheduleService = {
  /**
   * 获取计划列表
   */
  async getList() {
    return ScheduleModel.findAll();
  },

  /**
   * 获取计划详情
   */
  async getDetail(id) {
    const schedule = await ScheduleModel.findById(id);
    if (!schedule) {
      throw new AppError('切换计划不存在', 404);
    }
    return schedule;
  },

  /**
   * 创建切换计划
   */
  async create(data) {
    // 参数校验
    if (!data.name || !data.name.trim()) {
      throw new AppError('计划名称不能为空', 400);
    }
    if (!VALID_TYPES.includes(data.type)) {
      throw new AppError(`无效的切换类型，仅支持: ${VALID_TYPES.join(', ')}`, 400);
    }

    // 类型特定校验
    if (data.type === 'interval') {
      if (!data.intervalMinutes || data.intervalMinutes < 1) {
        throw new AppError('间隔类型需要设置有效的间隔分钟数（>=1）', 400);
      }
    }
    if (data.type === 'weekly') {
      if (data.weekDay === undefined || data.weekDay < 0 || data.weekDay > 6) {
        throw new AppError('每周类型需要设置星期几（0=周日, 1-6=周一至周六）', 400);
      }
    }

    const id = await ScheduleModel.create({
      name: data.name.trim(),
      type: data.type,
      intervalMinutes: data.type === 'interval' ? data.intervalMinutes : null,
      weekDay: data.type === 'weekly' ? data.weekDay : null,
      time: data.time || '08:00:00',
      categoryId: data.categoryId || null,
      isActive: data.isActive !== undefined ? data.isActive : 1,
    });

    logger.info(`切换计划已创建: ${data.name} (ID: ${id}, 类型: ${data.type})`);
    return ScheduleModel.findById(id);
  },

  /**
   * 更新切换计划
   */
  async update(id, data) {
    const schedule = await ScheduleModel.findById(id);
    if (!schedule) {
      throw new AppError('切换计划不存在', 404);
    }

    if (data.type && !VALID_TYPES.includes(data.type)) {
      throw new AppError(`无效的切换类型，仅支持: ${VALID_TYPES.join(', ')}`, 400);
    }

    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.type !== undefined) updateData.type = data.type;
    if (data.intervalMinutes !== undefined) updateData.intervalMinutes = data.intervalMinutes;
    if (data.weekDay !== undefined) updateData.weekDay = data.weekDay;
    if (data.time !== undefined) updateData.time = data.time;
    if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    await ScheduleModel.update(id, updateData);
    logger.info(`切换计划已更新: ID=${id}`);

    return ScheduleModel.findById(id);
  },

  /**
   * 删除切换计划
   */
  async delete(id) {
    const schedule = await ScheduleModel.findById(id);
    if (!schedule) {
      throw new AppError('切换计划不存在', 404);
    }

    await ScheduleModel.delete(id);
    logger.info(`切换计划已删除: ID=${id}, 名称=${schedule.name}`);
  },
};

module.exports = ScheduleService;
