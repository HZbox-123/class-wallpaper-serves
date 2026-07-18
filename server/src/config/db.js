/**
 * Class Wallpaper - 数据库连接模块
 * 基于 mysql2 的连接池管理
 */

const mysql = require('mysql2/promise');
const config = require('./index');
const { logger } = require('../utils/logger');

// 连接池实例
let pool = null;

/**
 * 获取数据库连接池（单例）
 * @returns {Promise<mysql.Pool>} 连接池对象
 */
async function getPool() {
  if (pool) {
    return pool;
  }

  try {
    pool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.name,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: 'utf8mb4',
      timezone: '+08:00', // 北京时间
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
    });

    // 测试连接
    const connection = await pool.getConnection();
    logger.info(`数据库连接成功: ${config.db.host}:${config.db.port}/${config.db.name}`);
    connection.release();

    return pool;
  } catch (err) {
    logger.error(`数据库连接失败: ${err.message}`, { stack: err.stack });
    throw err;
  }
}

/**
 * 执行 SQL 查询
 * @param {string} sql - SQL 语句
 * @param {Array} params - 查询参数
 * @returns {Promise<Array>} 查询结果
 */
async function query(sql, params = []) {
  const p = await getPool();
  // 使用 query() 而非 execute() 避免预编译语句参数类型校验问题
  const [rows] = await p.query(sql, params);
  return rows;
}

/**
 * 执行单行查询（返回第一条记录）
 * @param {string} sql - SQL 语句
 * @param {Array} params - 查询参数
 * @returns {Promise<Object|null>} 单行结果或 null
 */
async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/**
 * 执行插入操作
 * @param {string} sql - SQL 语句
 * @param {Array} params - 查询参数
 * @returns {Promise<Object>} 插入结果（包含 insertId）
 */
async function insert(sql, params = []) {
  const p = await getPool();
  const [result] = await p.query(sql, params);
  return result;
}

/**
 * 执行更新/删除操作
 * @param {string} sql - SQL 语句
 * @param {Array} params - 查询参数
 * @returns {Promise<Object>} 执行结果（包含 affectedRows）
 */
async function execute(sql, params = []) {
  const p = await getPool();
  const [result] = await p.query(sql, params);
  return result;
}

/**
 * 关闭连接池
 */
async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
    logger.info('数据库连接池已关闭');
  }
}

module.exports = {
  getPool,
  query,
  queryOne,
  insert,
  execute,
  closePool,
};
