/**
 * Class Wallpaper - 用户管理控制器
 * 管理员对用户的增删改查
 */

const UserService = require('../services/userService');
const { success, paginated, fail } = require('../utils/response');

const UserController = {
  /**
   * 获取用户列表
   * GET /api/users
   */
  async list(req, res, next) {
    try {
      const result = await UserService.getList(req.query);
      return paginated(res, result.list, result.pagination);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 创建用户
   * POST /api/users
   */
  async create(req, res, next) {
    try {
      const { username, password, nickname, role, className } = req.body;

      if (!username || !password) {
        return fail(res, '用户名和密码不能为空', 400);
      }

      const user = await UserService.create({ username, password, nickname, role, className });
      return success(res, user, '创建成功', 201);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 更新用户
   * PUT /api/users/:id
   */
  async update(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      const user = await UserService.update(id, req.body);
      return success(res, user, '更新成功');
    } catch (err) {
      next(err);
    }
  },

  /**
   * 删除用户
   * DELETE /api/users/:id
   */
  async delete(req, res, next) {
    try {
      const id = parseInt(req.params.id, 10);
      await UserService.delete(id);
      return success(res, null, '删除成功');
    } catch (err) {
      next(err);
    }
  },
};

module.exports = UserController;
