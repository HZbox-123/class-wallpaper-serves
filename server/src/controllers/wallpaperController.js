/**
 * Class Wallpaper - 壁纸控制器
 */

const WallpaperService = require('../services/wallpaperService');
const { success, paginated, fail } = require('../utils/response');

const WallpaperController = {
  /**
   * 壁纸列表
   * GET /api/wallpapers
   */
  async list(req, res, next) {
    try {
      const result = await WallpaperService.getList(req.query, req.user);
      return paginated(res, result.list, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 壁纸详情
   * GET /api/wallpapers/:id
   */
  async detail(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      const wallpaper = await WallpaperService.getDetail(id, req.user);
      return success(res, wallpaper);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 上传壁纸
   * POST /api/wallpapers
   */
  async upload(req, res, next) {
    try {
      const wallpaper = await WallpaperService.upload(req.file, req.body, req.user);
      return success(res, wallpaper, '上传成功', 201);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 更新壁纸
   * PUT /api/wallpapers/:id
   */
  async update(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      const wallpaper = await WallpaperService.update(id, req.body, req.user);
      return success(res, wallpaper, '更新成功');
    } catch (err) {
      next(err);
    }
  },

  /**
   * 审核壁纸
   * PATCH /api/wallpapers/:id/review
   */
  async review(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      const { status, reason } = req.body;
      if (!status) {
        return fail(res, '请指定审核状态', 400);
      }
      const wallpaper = await WallpaperService.review(id, { status, reason }, req.user);
      return success(res, wallpaper, '审核完成');
    } catch (err) {
      next(err);
    }
  },

  /**
   * 删除壁纸
   * DELETE /api/wallpapers/:id
   */
  async delete(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      await WallpaperService.delete(id, req.user);
      return success(res, null, '删除成功');
    } catch (err) {
      next(err);
    }
  },

  /**
   * 获取统计数据
   * GET /api/wallpapers/stats
   */
  async stats(req, res, next) {
    try {
      const stats = await WallpaperService.getStats();
      return success(res, stats);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 获取当前壁纸（Agent 接口）
   * GET /api/agent/wallpaper/current
   */
  async currentForAgent(req, res, next) {
    try {
      const wallpaper = await WallpaperService.getCurrentForAgent();
      return success(res, wallpaper);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = WallpaperController;
