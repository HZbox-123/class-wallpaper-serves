/**
 * Class Wallpaper - 认证业务逻辑
 * 处理用户注册、登录、Token 签发等核心逻辑
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const UserModel = require('../models/userModel');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');

const SALT_ROUNDS = 10;

const AuthService = {
  /**
   * 用户注册
   * @param {Object} params - { username, password, nickname, className }
   * @returns {Promise<Object>} { user, token }
   */
  async register({ username, password, nickname, className }) {
    // 校验用户名是否存在
    const existing = await UserModel.findByUsername(username);
    if (existing) {
      throw new AppError('用户名已被占用', 409);
    }

    // 密码强度校验
    if (!password || password.length < 6) {
      throw new AppError('密码长度不能少于6位', 400);
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // 创建用户
    const userId = await UserModel.create({
      username,
      password: hashedPassword,
      nickname: nickname || username,
      role: 'student',
      className,
    });

    logger.info(`新用户注册: ${username} (ID: ${userId})`);

    // 签发 Token
    const token = this.generateToken({ id: userId, username, role: 'student' });

    // 返回用户信息（不含密码）
    const user = await UserModel.findById(userId);

    return { user, token };
  },

  /**
   * 用户登录
   * @param {string} username - 用户名
   * @param {string} password - 明文密码
   * @returns {Promise<Object>} { user, token }
   */
  async login(username, password) {
    // 查找用户
    const user = await UserModel.findByUsername(username);
    if (!user) {
      throw new AppError('用户名或密码错误', 401);
    }

    // 检查账号状态
    if (user.status === 0) {
      throw new AppError('账号已被禁用，请联系管理员', 403);
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new AppError('用户名或密码错误', 401);
    }

    logger.info(`用户登录: ${username} (ID: ${user.id})`);

    // 签发 Token
    const token = this.generateToken({
      id: user.id,
      username: user.username,
      role: user.role,
    });

    // 返回用户信息（排除密码字段）
    const { password: _, ...userInfo } = user;

    return { user: userInfo, token };
  },

  /**
   * 生成 JWT Token
   * @param {Object} payload - { id, username, role }
   * @returns {string} JWT Token
   */
  generateToken(payload) {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
  },

  /**
   * 获取当前登录用户信息
   * @param {number} userId - 用户 ID
   * @returns {Promise<Object>} 用户信息
   */
  async getProfile(userId) {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }
    return user;
  },
};

module.exports = AuthService;
