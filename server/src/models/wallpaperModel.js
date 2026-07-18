/**
 * Class Wallpaper - 壁纸数据模型
 * 封装 wallpapers 表的所有数据库操作
 */

const { query, queryOne, insert, execute } = require('../config/db');

const TABLE = 'wallpapers';

const WallpaperModel = {
  /**
   * 壁纸列表（分页 + 筛选）
   * @param {Object} params - { page, pageSize, categoryId, status, uploaderId, keyword }
   * @returns {Promise<{ list: Array, total: number }>}
   */
  async findAll({ page = 1, pageSize = 20, categoryId, status, uploaderId, keyword } = {}) {
    // 确保数值类型（URL 参数是字符串）
    page = Number(page) || 1;
    pageSize = Number(pageSize) || 20;

    const conditions = [];
    const params = [];

    if (categoryId) {
      conditions.push('w.category_id = ?');
      params.push(categoryId);
    }
    if (status) {
      conditions.push('w.status = ?');
      params.push(status);
    }
    if (uploaderId) {
      conditions.push('w.uploader_id = ?');
      params.push(uploaderId);
    }
    if (keyword) {
      conditions.push('(w.title LIKE ? OR w.description LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * pageSize;

    // 总数
    const countResult = await queryOne(
      `SELECT COUNT(*) as total FROM ${TABLE} w ${where}`,
      params,
    );
    const total = countResult ? countResult.total : 0;

    // 列表（联查上传者和分类名）
    const list = await query(
      `SELECT w.id, w.title, w.description, w.file_url, w.file_key, w.file_size,
              w.width, w.height, w.category_id, w.uploader_id, w.status,
              w.reason, w.reviewer_id, w.reviewed_at, w.download_count,
              w.created_at, w.updated_at,
              u.nickname AS uploader_name,
              c.name AS category_name
       FROM ${TABLE} w
       LEFT JOIN users u ON w.uploader_id = u.id
       LEFT JOIN categories c ON w.category_id = c.id
       ${where}
       ORDER BY w.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset],
    );

    return { list, total };
  },

  /**
   * 根据 ID 查找壁纸
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    return queryOne(
      `SELECT w.*, u.nickname AS uploader_name, c.name AS category_name
       FROM ${TABLE} w
       LEFT JOIN users u ON w.uploader_id = u.id
       LEFT JOIN categories c ON w.category_id = c.id
       WHERE w.id = ?`,
      [id],
    );
  },

  /**
   * 创建壁纸记录
   * @param {Object} data
   * @returns {Promise<number>} 新壁纸 ID
   */
  async create(data) {
    const result = await insert(
      `INSERT INTO ${TABLE}
        (title, description, file_url, file_key, file_size, width, height, category_id, uploader_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.title,
        data.description || null,
        data.fileUrl,
        data.fileKey,
        data.fileSize || 0,
        data.width || null,
        data.height || null,
        data.categoryId || null,
        data.uploaderId,
        data.status || 'pending',
      ],
    );
    return result.insertId;
  },

  /**
   * 更新壁纸
   * @param {number} id
   * @param {Object} data
   * @returns {Promise<boolean>}
   */
  async update(id, data) {
    const fields = [];
    const params = [];

    if (data.title !== undefined) { fields.push('title = ?'); params.push(data.title); }
    if (data.description !== undefined) { fields.push('description = ?'); params.push(data.description); }
    if (data.categoryId !== undefined) { fields.push('category_id = ?'); params.push(data.categoryId); }
    if (data.status !== undefined) { fields.push('status = ?'); params.push(data.status); }
    if (data.reason !== undefined) { fields.push('reason = ?'); params.push(data.reason); }
    if (data.reviewerId !== undefined) { fields.push('reviewer_id = ?'); params.push(data.reviewerId); }
    if (data.reviewedAt !== undefined) { fields.push('reviewed_at = ?'); params.push(data.reviewedAt); }
    if (data.downloadCount !== undefined) { fields.push('download_count = ?'); params.push(data.downloadCount); }

    if (fields.length === 0) return false;

    params.push(id);
    const result = await execute(
      `UPDATE ${TABLE} SET ${fields.join(', ')} WHERE id = ?`,
      params,
    );
    return result.affectedRows > 0;
  },

  /**
   * 删除壁纸
   * @param {number} id
   * @returns {Promise<boolean>}
   */
  async delete(id) {
    const result = await execute(`DELETE FROM ${TABLE} WHERE id = ?`, [id]);
    return result.affectedRows > 0;
  },

  /**
   * 随机获取一批已审核的壁纸
   * @param {number} limit - 数量
   * @param {number|null} categoryId - 按分类筛选
   * @returns {Promise<Array>}
   */
  async findRandom(limit = 1, categoryId = null) {
    const conditions = ['status = ?'];
    const params = ['approved'];

    if (categoryId) {
      conditions.push('category_id = ?');
      params.push(categoryId);
    }

    return query(
      `SELECT * FROM ${TABLE}
       WHERE ${conditions.join(' AND ')}
       ORDER BY RAND() LIMIT ?`,
      [...params, limit],
    );
  },

  /**
   * 增加下载次数
   * @param {number} id
   * @returns {Promise<boolean>}
   */
  async incrementDownload(id) {
    const result = await execute(
      `UPDATE ${TABLE} SET download_count = download_count + 1 WHERE id = ?`,
      [id],
    );
    return result.affectedRows > 0;
  },
};

module.exports = WallpaperModel;
