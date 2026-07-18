/**
 * Class Wallpaper - 分类控制器
 */

const CategoryService = require('../services/categoryService');
const { success, fail } = require('../utils/response');

const CategoryController = {
  /**
   * 获取全部分类
   * GET /api/categories
   */
  async list(req, res, next) {
    try {
      const list = await CategoryService.getList();
      return success(res, list);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 创建分类
   * POST /api/categories
   */
  async create(req, res, next) {
    try {
      const { name, description, sortOrder } = req.body;
      if (!name) {
        return fail(res, '分类名称不能为空', 400);
      }
      const category = await CategoryService.create({ name, description, sortOrder });
      return success(res, category, '创建成功', 201);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 更新分类
   * PUT /api/categories/:id
   */
  async update(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      const category = await CategoryService.update(id, req.body);
      return success(res, category, '更新成功');
    } catch (err) {
      next(err);
    }
  },

  /**
   * 删除分类
   * DELETE /api/categories/:id
   */
  async delete(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      await CategoryService.delete(id);
      return success(res, null, '删除成功');
    } catch (err) {
      next(err);
    }
  },
};

module.exports = CategoryController;
