/**
 * Class Wallpaper - 用户数据模型
 * 封装 users 表的所有数据库操作
 */

const { query, queryOne, insert, execute } = require('../config/db');

const TABLE = 'users';

const UserModel = {
  /**
   * 根据用户名查找用户
   * @param {string} username - 用户名
   * @returns {Promise<Object|null>} 用户对象或 null
   */
  async findByUsername(username) {
    return queryOne(`SELECT * FROM ${TABLE} WHERE username = ?`, [username]);
  },

  /**
   * 根据 ID 查找用户
   * @param {number} id - 用户 ID
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    return queryOne(
      `SELECT id, username, nickname, avatar, role, class_name, status, created_at, updated_at
       FROM ${TABLE} WHERE id = ?`,
      [id],
    );
  },

  /**
   * 创建用户
   * @param {Object} user - { username, password, nickname, role, className }
   * @returns {Promise<number>} 新用户 ID
   */
  async create(user) {
    const result = await insert(
      `INSERT INTO ${TABLE} (username, password, nickname, role, class_name)
       VALUES (?, ?, ?, ?, ?)`,
      [user.username, user.password, user.nickname || null, user.role || 'student', user.className || null],
    );
    return result.insertId;
  },

  /**
   * 获取用户列表（分页）
   * @param {Object} params - { page, pageSize, role, status, keyword }
   * @returns {Promise<{ list: Array, total: number }>}
   */
  async findAll({ page = 1, pageSize = 20, role, status, keyword } = {}) {
    // 确保数值类型（URL 参数是字符串）
    page = Number(page) || 1;
    pageSize = Number(pageSize) || 20;

    const conditions = [];
    const params = [];

    if (role) {
      conditions.push('role = ?');
      params.push(role);
    }
    if (status !== undefined && status !== '') {
      conditions.push('status = ?');
      params.push(status);
    }
    if (keyword) {
      conditions.push('(username LIKE ? OR nickname LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * pageSize;

    // 查询总数
    const countResult = await queryOne(
      `SELECT COUNT(*) as total FROM ${TABLE} ${where}`,
      params,
    );
    const total = countResult ? countResult.total : 0;

    // 查询列表（排除密码字段）
    const list = await query(
      `SELECT id, username, nickname, avatar, role, class_name, status, created_at, updated_at
       FROM ${TABLE} ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset],
    );

    return { list, total };
  },

  /**
   * 更新用户信息
   * @param {number} id - 用户 ID
   * @param {Object} data - 更新字段
   * @returns {Promise<boolean>}
   */
  async update(id, data) {
    const fields = [];
    const params = [];

    if (data.nickname !== undefined) {
      fields.push('nickname = ?');
      params.push(data.nickname);
    }
    if (data.avatar !== undefined) {
      fields.push('avatar = ?');
      params.push(data.avatar);
    }
    if (data.role !== undefined) {
      fields.push('role = ?');
      params.push(data.role);
    }
    if (data.className !== undefined) {
      fields.push('class_name = ?');
      params.push(data.className);
    }
    if (data.status !== undefined) {
      fields.push('status = ?');
      params.push(data.status);
    }
    if (data.password !== undefined) {
      fields.push('password = ?');
      params.push(data.password);
    }

    if (fields.length === 0) {
      return false;
    }

    params.push(id);
    const result = await execute(
      `UPDATE ${TABLE} SET ${fields.join(', ')} WHERE id = ?`,
      params,
    );
    return result.affectedRows > 0;
  },

  /**
   * 删除用户
   * @param {number} id - 用户 ID
   * @returns {Promise<boolean>}
   */
  async delete(id) {
    const result = await execute(`DELETE FROM ${TABLE} WHERE id = ?`, [id]);
    return result.affectedRows > 0;
  },

  /**
   * 统计用户数量
   * @param {string} [role] - 按角色筛选
   * @returns {Promise<number>}
   */
  async count(role) {
    if (role) {
      const row = await queryOne(`SELECT COUNT(*) as total FROM ${TABLE} WHERE role = ?`, [role]);
      return row ? row.total : 0;
    }
    const row = await queryOne(`SELECT COUNT(*) as total FROM ${TABLE}`);
    return row ? row.total : 0;
  },
};

module.exports = UserModel;
