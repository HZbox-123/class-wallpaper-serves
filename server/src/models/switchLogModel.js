/**
 * Class Wallpaper - 切换记录数据模型
 * 封装 switch_logs 表的数据库操作
 */

const { query, queryOne, insert } = require('../config/db');

const TABLE = 'switch_logs';

const SwitchLogModel = {
  /**
   * 分页查询切换记录
   * @param {Object} params - { page, pageSize, wallpaperId, scheduleId, result, deviceName, startDate, endDate }
   * @returns {Promise<{ list: Array, total: number }>}
   */
  async findAll({ page = 1, pageSize = 20, wallpaperId, scheduleId, result, deviceName, startDate, endDate } = {}) {
    // 确保数值类型（URL 参数是字符串）
    page = Number(page) || 1;
    pageSize = Number(pageSize) || 20;

    const conditions = [];
    const params = [];

    if (wallpaperId) {
      conditions.push('l.wallpaper_id = ?');
      params.push(wallpaperId);
    }
    if (scheduleId) {
      conditions.push('l.schedule_id = ?');
      params.push(scheduleId);
    }
    if (result) {
      conditions.push('l.result = ?');
      params.push(result);
    }
    if (deviceName) {
      conditions.push('l.device_name LIKE ?');
      params.push(`%${deviceName}%`);
    }
    if (startDate) {
      conditions.push('l.created_at >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('l.created_at <= ?');
      params.push(endDate);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * pageSize;

    // 总数
    const countResult = await queryOne(
      `SELECT COUNT(*) as total FROM ${TABLE} l ${where}`,
      params,
    );
    const total = countResult ? countResult.total : 0;

    // 列表（联查壁纸标题）
    const list = await query(
      `SELECT l.*, w.title AS wallpaper_title
       FROM ${TABLE} l
       LEFT JOIN wallpapers w ON l.wallpaper_id = w.id
       ${where}
       ORDER BY l.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset],
    );

    return { list, total };
  },

  /**
   * 创建切换记录
   * @param {Object} data - { wallpaperId, scheduleId, deviceIp, deviceName, result, errorMessage }
   * @returns {Promise<number>}
   */
  async create(data) {
    const result = await insert(
      `INSERT INTO ${TABLE}
        (wallpaper_id, schedule_id, device_ip, device_name, result, error_message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.wallpaperId,
        data.scheduleId || null,
        data.deviceIp || null,
        data.deviceName || null,
        data.result || 'success',
        data.errorMessage || null,
      ],
    );
    return result.insertId;
  },

  /**
   * 统计切换统计数据
   * @returns {Promise<Object>}
   */
  async getStats() {
    const total = await queryOne(`SELECT COUNT(*) as total FROM ${TABLE}`);
    const success = await queryOne(
      `SELECT COUNT(*) as total FROM ${TABLE} WHERE result = 'success'`,
    );
    const failed = await queryOne(
      `SELECT COUNT(*) as total FROM ${TABLE} WHERE result = 'failed'`,
    );

    // 最近 7 天每日切换次数
    const dailyStats = await query(
      `SELECT DATE(created_at) as date, COUNT(*) as count
       FROM ${TABLE}
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
       GROUP BY DATE(created_at)
       ORDER BY date ASC`,
    );

    return {
      total: total ? total.total : 0,
      success: success ? success.total : 0,
      failed: failed ? failed.total : 0,
      dailyStats,
    };
  },
};

module.exports = SwitchLogModel;
