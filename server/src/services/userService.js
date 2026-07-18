/**
 * Class Wallpaper - 用户管理业务逻辑
 * 管理员对用户的 CRUD 操作
 */

const bcrypt = require('bcryptjs');
const UserModel = require('../models/userModel');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');

const SALT_ROUNDS = 10;

const UserService = {
  /**
   * 获取用户列表（分页）
   * @param {Object} query - 查询参数
   * @returns {Promise<Object>} { list, pagination }
   */
  async getList(query) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize, 10) || 20));

    const { list, total } = await UserModel.findAll({
      page,
      pageSize,
      role: query.role || undefined,
      status: query.status !== undefined && query.status !== '' ? parseInt(query.status, 10) : undefined,
      keyword: query.keyword || undefined,
    });

    return {
      list,
      pagination: { page, pageSize, total },
    };
  },

  /**
   * 创建用户（管理员）
   * @param {Object} params - { username, password, nickname, role, className }
   * @returns {Promise<Object>} 新用户信息
   */
  async create(params) {
    const { username, password, nickname, role, className } = params;

    // 检查用户名是否已存在
    const existing = await UserModel.findByUsername(username);
    if (existing) {
      throw new AppError('用户名已被占用', 409);
    }

    // 密码强度校验
    if (!password || password.length < 6) {
      throw new AppError('密码长度不能少于6位', 400);
    }

    // 校验角色
    if (role && !['admin', 'student'].includes(role)) {
      throw new AppError('无效的用户角色', 400);
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const userId = await UserModel.create({
      username,
      password: hashedPassword,
      nickname: nickname || username,
      role: role || 'student',
      className,
    });

    logger.info(`管理员创建用户: ${username} (ID: ${userId}, 角色: ${role || 'student'})`);

    return UserModel.findById(userId);
  },

  /**
   * 更新用户
   * @param {number} id - 用户 ID
   * @param {Object} data - 更新数据
   * @returns {Promise<Object>} 更新后的用户信息
   */
  async update(id, data) {
    const user = await UserModel.findById(id);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    // 不允许修改自己为非管理员
    if (data.role && data.role !== 'admin' && user.username === 'admin') {
      throw new AppError('不能修改超级管理员的角色', 400);
    }

    const updateData = {};
    if (data.nickname !== undefined) updateData.nickname = data.nickname;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.className !== undefined) updateData.className = data.className;
    if (data.status !== undefined) updateData.status = data.status;

    // 如果提供了新密码，加密后更新
    if (data.password) {
      if (data.password.length < 6) {
        throw new AppError('密码长度不能少于6位', 400);
      }
      updateData.password = await bcrypt.hash(data.password, SALT_ROUNDS);
    }

    const updated = await UserModel.update(id, updateData);
    if (!updated) {
      throw new AppError('更新失败', 500);
    }

    logger.info(`用户信息已更新: ID=${id}`);

    return UserModel.findById(id);
  },

  /**
   * 删除用户
   * @param {number} id - 用户 ID
   * @returns {Promise<void>}
   */
  async delete(id) {
    const user = await UserModel.findById(id);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    // 保护超级管理员
    if (user.username === 'admin') {
      throw new AppError('不能删除超级管理员', 400);
    }

    await UserModel.delete(id);
    logger.info(`用户已删除: ID=${id}, 用户名=${user.username}`);
  },
};

module.exports = UserService;
