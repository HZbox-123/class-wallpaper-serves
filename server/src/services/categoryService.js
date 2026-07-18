/**
 * Class Wallpaper - 分类业务逻辑
 */

const CategoryModel = require('../models/categoryModel');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');

const CategoryService = {
  /**
   * 获取全部分类
   */
  async getList() {
    return CategoryModel.findAll();
  },

  /**
   * 获取启用分类
   */
  async getActiveList() {
    return CategoryModel.findActive();
  },

  /**
   * 创建分类
   */
  async create({ name, description, sortOrder }) {
    if (!name || !name.trim()) {
      throw new AppError('分类名称不能为空', 400);
    }

    const existing = await CategoryModel.findByName(name.trim());
    if (existing) {
      throw new AppError('分类名称已存在', 409);
    }

    const id = await CategoryModel.create({
      name: name.trim(),
      description: description || null,
      sortOrder: sortOrder || 0,
    });

    logger.info(`分类已创建: ${name} (ID: ${id})`);
    return CategoryModel.findById(id);
  },

  /**
   * 更新分类
   */
  async update(id, data) {
    const category = await CategoryModel.findById(id);
    if (!category) {
      throw new AppError('分类不存在', 404);
    }

    // 检查名称冲突
    if (data.name && data.name.trim() !== category.name) {
      const existing = await CategoryModel.findByName(data.name.trim());
      if (existing) {
        throw new AppError('分类名称已被占用', 409);
      }
    }

    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.description !== undefined) updateData.description = data.description;
    if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;
    if (data.status !== undefined) updateData.status = data.status;

    await CategoryModel.update(id, updateData);
    logger.info(`分类已更新: ID=${id}`);
    return CategoryModel.findById(id);
  },

  /**
   * 删除分类
   */
  async delete(id) {
    const category = await CategoryModel.findById(id);
    if (!category) {
      throw new AppError('分类不存在', 404);
    }

    // 检查分类下是否有壁纸
    const count = await CategoryModel.countWallpapers(id);
    if (count > 0) {
      throw new AppError(`该分类下还有 ${count} 张壁纸，无法删除`, 400);
    }

    await CategoryModel.delete(id);
    logger.info(`分类已删除: ID=${id}, 名称=${category.name}`);
  },
};

module.exports = CategoryService;
