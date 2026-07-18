/**
 * Class Wallpaper - 认证控制器
 * 处理登录、注册、获取用户信息的 HTTP 请求
 */

const AuthService = require('../services/authService');
const { success, fail } = require('../utils/response');
const { logger } = require('../utils/logger');

const AuthController = {
  /**
   * 用户注册
   * POST /api/auth/register
   */
  async register(req, res, next) {
    try {
      const { username, password, nickname, className } = req.body;

      // 参数校验
      if (!username || !password) {
        return fail(res, '用户名和密码不能为空', 400);
      }

      const result = await AuthService.register({ username, password, nickname, className });
      return success(res, result, '注册成功', 201);
    } catch (err) {
      next(err);
    }
  },

  /**
   * 用户登录
   * POST /api/auth/login
   */
  async login(req, res, next) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return fail(res, '用户名和密码不能为空', 400);
      }

      const result = await AuthService.login(username, password);
      return success(res, result, '登录成功');
    } catch (err) {
      next(err);
    }
  },

  /**
   * 获取当前用户信息
   * GET /api/auth/userinfo
   */
  async getUserInfo(req, res, next) {
    try {
      const user = await AuthService.getProfile(req.user.id);
      return success(res, user);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = AuthController;
