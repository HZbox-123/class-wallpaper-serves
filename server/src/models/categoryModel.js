/**
 * Class Wallpaper - 分类数据模型
 * 封装 categories 表的所有数据库操作
 */

const { query, queryOne, insert, execute } = require('../config/db');

const TABLE = 'categories';

const CategoryModel = {
  /**
   * 获取全部分类列表（按排序号升序）
   * @returns {Promise<Array>}
   */
  async findAll() {
    return query(
      `SELECT id, name, description, sort_order, status, created_at, updated_at
       FROM ${TABLE} ORDER BY sort_order ASC, id ASC`,
    );
  },

  /**
   * 获取启用的分类列表
   * @returns {Promise<Array>}
   */
  async findActive() {
    return query(
      `SELECT id, name, description, sort_order, created_at
       FROM ${TABLE} WHERE status = 1 ORDER BY sort_order ASC, id ASC`,
    );
  },

  /**
   * 根据 ID 查找分类
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    return queryOne(`SELECT * FROM ${TABLE} WHERE id = ?`, [id]);
  },

  /**
   * 根据名称查找分类
   * @param {string} name
   * @returns {Promise<Object|null>}
   */
  async findByName(name) {
    return queryOne(`SELECT * FROM ${TABLE} WHERE name = ?`, [name]);
  },

  /**
   * 创建分类
   * @param {Object} data - { name, description, sortOrder }
   * @returns {Promise<number>} 新分类 ID
   */
  async create(data) {
    const result = await insert(
      `INSERT INTO ${TABLE} (name, description, sort_order) VALUES (?, ?, ?)`,
      [data.name, data.description || null, data.sortOrder || 0],
    );
    return result.insertId;
  },

  /**
   * 更新分类
   * @param {number} id
   * @param {Object} data - { name, description, sortOrder, status }
   * @returns {Promise<boolean>}
   */
  async update(id, data) {
    const fields = [];
    const params = [];

    if (data.name !== undefined) { fields.push('name = ?'); params.push(data.name); }
    if (data.description !== undefined) { fields.push('description = ?'); params.push(data.description); }
    if (data.sortOrder !== undefined) { fields.push('sort_order = ?'); params.push(data.sortOrder); }
    if (data.status !== undefined) { fields.push('status = ?'); params.push(data.status); }

    if (fields.length === 0) return false;

    params.push(id);
    const result = await execute(
      `UPDATE ${TABLE} SET ${fields.join(', ')} WHERE id = ?`,
      params,
    );
    return result.affectedRows > 0;
  },

  /**
   * 删除分类
   * @param {number} id
   * @returns {Promise<boolean>}
   */
  async delete(id) {
    const result = await execute(`DELETE FROM ${TABLE} WHERE id = ?`, [id]);
    return result.affectedRows > 0;
  },

  /**
   * 统计分类下的壁纸数量
   * @param {number} categoryId
   * @returns {Promise<number>}
   */
  async countWallpapers(categoryId) {
    const row = await queryOne(
      'SELECT COUNT(*) as total FROM wallpapers WHERE category_id = ?',
      [categoryId],
    );
    return row ? row.total : 0;
  },
};

module.exports = CategoryModel;
