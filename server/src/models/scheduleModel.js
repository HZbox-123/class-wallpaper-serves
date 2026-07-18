/**
 * Class Wallpaper - 切换计划数据模型
 * 封装 schedules 表的数据库操作
 */

const { query, queryOne, insert, execute } = require('../config/db');

const TABLE = 'schedules';

const ScheduleModel = {
  /**
   * 获取全部切换计划列表
   * @param {Object} params - { isActive }
   * @returns {Promise<Array>}
   */
  async findAll({ isActive } = {}) {
    const conditions = [];
    const params = [];

    if (isActive !== undefined) {
      conditions.push('s.is_active = ?');
      params.push(isActive ? 1 : 0);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    return query(
      `SELECT s.*, c.name AS category_name
       FROM ${TABLE} s
       LEFT JOIN categories c ON s.category_id = c.id
       ${where}
       ORDER BY s.created_at DESC`,
      params,
    );
  },

  /**
   * 获取所有已启用的计划
   * @returns {Promise<Array>}
   */
  async findActive() {
    return this.findAll({ isActive: true });
  },

  /**
   * 根据 ID 查找
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    return queryOne(
      `SELECT s.*, c.name AS category_name
       FROM ${TABLE} s
       LEFT JOIN categories c ON s.category_id = c.id
       WHERE s.id = ?`,
      [id],
    );
  },

  /**
   * 创建切换计划
   * @param {Object} data
   * @returns {Promise<number>}
   */
  async create(data) {
    const result = await insert(
      `INSERT INTO ${TABLE}
        (name, type, interval_minutes, week_day, time, category_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name,
        data.type || 'daily',
        data.intervalMinutes || null,
        data.weekDay !== undefined ? data.weekDay : null,
        data.time || '08:00:00',
        data.categoryId || null,
        data.isActive !== undefined ? data.isActive : 1,
      ],
    );
    return result.insertId;
  },

  /**
   * 更新切换计划
   * @param {number} id
   * @param {Object} data
   * @returns {Promise<boolean>}
   */
  async update(id, data) {
    const fields = [];
    const params = [];

    if (data.name !== undefined) { fields.push('name = ?'); params.push(data.name); }
    if (data.type !== undefined) { fields.push('type = ?'); params.push(data.type); }
    if (data.intervalMinutes !== undefined) { fields.push('interval_minutes = ?'); params.push(data.intervalMinutes); }
    if (data.weekDay !== undefined) { fields.push('week_day = ?'); params.push(data.weekDay); }
    if (data.time !== undefined) { fields.push('time = ?'); params.push(data.time); }
    if (data.categoryId !== undefined) { fields.push('category_id = ?'); params.push(data.categoryId); }
    if (data.isActive !== undefined) { fields.push('is_active = ?'); params.push(data.isActive); }
    if (data.lastRunAt !== undefined) { fields.push('last_run_at = ?'); params.push(data.lastRunAt); }

    if (fields.length === 0) return false;

    params.push(id);
    const result = await execute(
      `UPDATE ${TABLE} SET ${fields.join(', ')} WHERE id = ?`,
      params,
    );
    return result.affectedRows > 0;
  },

  /**
   * 删除切换计划
   * @param {number} id
   * @returns {Promise<boolean>}
   */
  async delete(id) {
    const result = await execute(`DELETE FROM ${TABLE} WHERE id = ?`, [id]);
    return result.affectedRows > 0;
  },
};

module.exports = ScheduleModel;
