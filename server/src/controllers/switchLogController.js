/**
 * Class Wallpaper - 切换记录控制器
 */

const SwitchLogModel = require('../models/switchLogModel');
const { success, paginated } = require('../utils/response');

const SwitchLogController = {
  /**
   * 切换记录列表
   * GET /api/logs
   */
  async list(req, res, next) {
    try {
      const result = await SwitchLogModel.findAll(req.query);
      return paginated(res, result.list, {
        page: parseInt(req.query.page, 10) || 1,
        pageSize: parseInt(req.query.pageSize, 10) || 20,
        total: result.total,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * 切换统计
   * GET /api/logs/stats
   */
  async stats(req, res, next) {
    try {
      const stats = await SwitchLogModel.getStats();
      return success(res, stats);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = SwitchLogController;
