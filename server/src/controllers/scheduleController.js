/**
 * Class Wallpaper - 切换计划控制器
 */

const ScheduleService = require('../services/scheduleService');
const { success, fail } = require('../utils/response');

const ScheduleController = {
  /**
   * 计划列表
   * GET /api/schedules
   */
  async list(req, res, next) {
    try {
      const list = await ScheduleService.getList();
      return success(res, list);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 计划详情
   * GET /api/schedules/:id
   */
  async detail(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      const schedule = await ScheduleService.getDetail(id);
      return success(res, schedule);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 创建计划
   * POST /api/schedules
   */
  async create(req, res, next) {
    try {
      const { name, type, intervalMinutes, weekDay, time, categoryId, isActive } = req.body;
      if (!name) {
        return fail(res, '计划名称不能为空', 400);
      }
      const schedule = await ScheduleService.create({
        name, type, intervalMinutes, weekDay, time, categoryId, isActive,
      });
      return success(res, schedule, '创建成功', 201);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 更新计划
   * PUT /api/schedules/:id
   */
  async update(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      const schedule = await ScheduleService.update(id, req.body);
      return success(res, schedule, '更新成功');
    } catch (err) {
      next(err);
    }
  },

  /**
   * 删除计划
   * DELETE /api/schedules/:id
   */
  async delete(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      await ScheduleService.delete(id);
      return success(res, null, '删除成功');
    } catch (err) {
      next(err);
    }
  },
};

module.exports = ScheduleController;
