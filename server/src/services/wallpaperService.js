/**
 * Class Wallpaper - 壁纸业务逻辑
 * 壁纸 CRUD、上传、审核、随机选取
 */

const WallpaperModel = require('../models/wallpaperModel');
const cosService = require('./cosService');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');

const WallpaperService = {
  /**
   * 壁纸列表（分页 + 筛选）
   */
  async getList(query, currentUser) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize, 10) || 20));

    // 学生只能看到自己上传的壁纸
    const isAdmin = currentUser.role === 'admin';

    const params = {
      page,
      pageSize,
      categoryId: query.categoryId || undefined,
      status: query.status || undefined,
      keyword: query.keyword || undefined,
    };

    // 非管理员只能看自己的
    if (!isAdmin) {
      params.uploaderId = currentUser.id;
    }

    const { list, total } = await WallpaperModel.findAll(params);

    return {
      list,
      pagination: { page, pageSize, total },
    };
  },

  /**
   * 获取壁纸详情
   */
  async getDetail(id, currentUser) {
    const wallpaper = await WallpaperModel.findById(id);
    if (!wallpaper) {
      throw new AppError('壁纸不存在', 404);
    }

    // 学生只能看自己上传的或已审核的
    if (currentUser.role !== 'admin') {
      if (wallpaper.uploader_id !== currentUser.id && wallpaper.status !== 'approved') {
        throw new AppError('壁纸不存在', 404);
      }
    }

    return wallpaper;
  },

  /**
   * 上传壁纸
   */
  async upload(file, body, currentUser) {
    if (!file) {
      throw new AppError('请选择要上传的文件', 400);
    }

    if (!body.title || !body.title.trim()) {
      throw new AppError('壁纸标题不能为空', 400);
    }

    // 上传到 COS
    const cosResult = await cosService.uploadFile(file);

    // 判断是否需要审核（学生上传需要审核，管理员直接通过）
    const isAdmin = currentUser.role === 'admin';
    const status = isAdmin ? 'approved' : 'pending';

    // 创建壁纸记录
    const id = await WallpaperModel.create({
      title: body.title.trim(),
      description: body.description || null,
      fileUrl: cosResult.url,
      fileKey: cosResult.key,
      fileSize: cosResult.size,
      categoryId: body.categoryId || null,
      uploaderId: currentUser.id,
      status,
    });

    // 管理员上传的直接记录审核信息
    if (isAdmin) {
      await WallpaperModel.update(id, {
        reviewerId: currentUser.id,
        reviewedAt: new Date(),
      });
    }

    logger.info(
      `壁纸上${isAdmin ? '传' : '投稿'}成功: ${body.title} (ID: ${id}, 状态: ${status})`,
    );

    return WallpaperModel.findById(id);
  },

  /**
   * 更新壁纸信息
   */
  async update(id, data, currentUser) {
    const wallpaper = await WallpaperModel.findById(id);
    if (!wallpaper) {
      throw new AppError('壁纸不存在', 404);
    }

    // 学生只能编辑自己的壁纸，且只能编辑待审核的
    if (currentUser.role !== 'admin') {
      if (wallpaper.uploader_id !== currentUser.id) {
        throw new AppError('无权修改此壁纸', 403);
      }
      if (wallpaper.status !== 'pending') {
        throw new AppError('已审核的壁纸无法修改', 400);
      }
    }

    const updateData = {};
    if (data.title !== undefined) updateData.title = data.title.trim();
    if (data.description !== undefined) updateData.description = data.description;
    if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;

    await WallpaperModel.update(id, updateData);
    logger.info(`壁纸已更新: ID=${id}`);

    return WallpaperModel.findById(id);
  },

  /**
   * 审核壁纸
   */
  async review(id, { status, reason }, currentUser) {
    if (currentUser.role !== 'admin') {
      throw new AppError('权限不足', 403);
    }

    const wallpaper = await WallpaperModel.findById(id);
    if (!wallpaper) {
      throw new AppError('壁纸不存在', 404);
    }

    if (!['approved', 'rejected'].includes(status)) {
      throw new AppError('审核状态无效，仅支持 approved/rejected', 400);
    }

    if (status === 'rejected' && !reason) {
      throw new AppError('拒绝时必须填写原因', 400);
    }

    await WallpaperModel.update(id, {
      status,
      reason: reason || null,
      reviewerId: currentUser.id,
      reviewedAt: new Date(),
    });

    logger.info(`壁纸审核完成: ID=${id}, 结果=${status}${reason ? `, 原因=${reason}` : ''}`);

    return WallpaperModel.findById(id);
  },

  /**
   * 删除壁纸
   */
  async delete(id, currentUser) {
    const wallpaper = await WallpaperModel.findById(id);
    if (!wallpaper) {
      throw new AppError('壁纸不存在', 404);
    }

    // 学生只能删除自己的待审核壁纸
    if (currentUser.role !== 'admin') {
      if (wallpaper.uploader_id !== currentUser.id) {
        throw new AppError('无权删除此壁纸', 403);
      }
      if (wallpaper.status !== 'pending') {
        throw new AppError('已审核的壁纸无法删除', 400);
      }
    }

    // 删除 COS 文件
    await cosService.deleteFile(wallpaper.file_key);

    // 删除数据库记录
    await WallpaperModel.delete(id);

    logger.info(`壁纸已删除: ID=${id}`);
  },

  /**
   * 获取当前应使用的壁纸（Agent 使用）
   * 优先返回调度器选中的壁纸，无调度器时随机选取
   */
  async getCurrentForAgent() {
    // 优先使用调度器的当前壁纸
    const scheduler = require('./schedulerService');
    const current = scheduler.getCurrentWallpaper();
    if (current) {
      return current;
    }

    // 兜底：随机选取一张已审核壁纸
    const wallpapers = await WallpaperModel.findRandom(1);
    if (wallpapers.length === 0) {
      return null;
    }
    return wallpapers[0];
  },

  /**
   * 获取首页统计数据
   */
  async getStats() {
    const [total, approved, pending, rejected] = await Promise.all([
      WallpaperModel.findAll({ pageSize: 1 }).then(r => r.total),
      WallpaperModel.findAll({ status: 'approved', pageSize: 1 }).then(r => r.total),
      WallpaperModel.findAll({ status: 'pending', pageSize: 1 }).then(r => r.total),
      WallpaperModel.findAll({ status: 'rejected', pageSize: 1 }).then(r => r.total),
    ]);

    return { total, approved, pending, rejected };
  },
};

module.exports = WallpaperService;
