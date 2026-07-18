/**
 * Class Wallpaper - 数据库初始化脚本
 * 创建数据库和初始表结构
 * 运行方式: npm run db:init
 */

const mysql = require('mysql2/promise');
const config = require('./index');
const { logger } = require('../utils/logger');

async function initDatabase() {
  let connection;

  try {
    // 先连接到 MySQL 但不指定数据库
    connection = await mysql.createConnection({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
    });

    logger.info('已连接到 MySQL 服务器');

    // 创建数据库（如果不存在）
    await connection.execute(
      `CREATE DATABASE IF NOT EXISTS \`${config.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    logger.info(`数据库 ${config.db.name} 已就绪`);

    // 切换到目标数据库
    await connection.changeUser({ database: config.db.name });

    // ========================================
    // 创建用户表
    // ========================================
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '用户ID',
        username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
        password VARCHAR(255) NOT NULL COMMENT '密码（bcrypt 加密）',
        nickname VARCHAR(50) DEFAULT NULL COMMENT '昵称',
        avatar VARCHAR(500) DEFAULT NULL COMMENT '头像 URL',
        role ENUM('admin', 'student') NOT NULL DEFAULT 'student' COMMENT '角色: admin=超级管理员, student=学生',
        class_name VARCHAR(100) DEFAULT NULL COMMENT '班级名称（学生）',
        status TINYINT NOT NULL DEFAULT 1 COMMENT '状态: 1=启用, 0=禁用',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_role (role),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表'
    `);
    logger.info('用户表 users 已就绪');

    // ========================================
    // 创建壁纸分类表
    // ========================================
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '分类ID',
        name VARCHAR(50) NOT NULL COMMENT '分类名称',
        description VARCHAR(200) DEFAULT NULL COMMENT '分类描述',
        sort_order INT NOT NULL DEFAULT 0 COMMENT '排序号（越小越靠前）',
        status TINYINT NOT NULL DEFAULT 1 COMMENT '状态: 1=启用, 0=禁用',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        UNIQUE KEY uk_name (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='壁纸分类表'
    `);
    logger.info('分类表 categories 已就绪');

    // ========================================
    // 创建壁纸表
    // ========================================
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS wallpapers (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '壁纸ID',
        title VARCHAR(100) NOT NULL COMMENT '壁纸标题',
        description VARCHAR(500) DEFAULT NULL COMMENT '壁纸描述',
        file_url VARCHAR(500) NOT NULL COMMENT '文件 COS URL',
        file_key VARCHAR(200) NOT NULL COMMENT '文件 COS Key',
        file_size INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '文件大小（字节）',
        width INT UNSIGNED DEFAULT NULL COMMENT '图片宽度（像素）',
        height INT UNSIGNED DEFAULT NULL COMMENT '图片高度（像素）',
        category_id INT UNSIGNED DEFAULT NULL COMMENT '分类ID',
        uploader_id INT UNSIGNED NOT NULL COMMENT '上传者ID',
        status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending' COMMENT '审核状态: pending=待审核, approved=已通过, rejected=已拒绝',
        reason VARCHAR(500) DEFAULT NULL COMMENT '审核拒绝原因',
        reviewer_id INT UNSIGNED DEFAULT NULL COMMENT '审核人ID',
        reviewed_at DATETIME DEFAULT NULL COMMENT '审核时间',
        download_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '下载次数',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_category (category_id),
        INDEX idx_status (status),
        INDEX idx_uploader (uploader_id),
        INDEX idx_created_at (created_at),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
        FOREIGN KEY (uploader_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='壁纸表'
    `);
    logger.info('壁纸张表 wallpapers 已就绪');

    // ========================================
    // 创建壁纸切换计划表
    // ========================================
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS schedules (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '计划ID',
        name VARCHAR(100) NOT NULL COMMENT '计划名称',
        type ENUM('daily', 'weekly', 'interval') NOT NULL DEFAULT 'daily' COMMENT '切换类型: daily=每日, weekly=每周, interval=间隔',
        interval_minutes INT UNSIGNED DEFAULT NULL COMMENT '间隔分钟数（interval 类型时使用）',
        week_day TINYINT DEFAULT NULL COMMENT '星期几（weekly 类型时使用, 0=周日, 1-6=周一至周六）',
        time TIME NOT NULL DEFAULT '08:00:00' COMMENT '触发时间（daily/weekly 类型时使用）',
        category_id INT UNSIGNED DEFAULT NULL COMMENT '指定分类（null 表示全部）',
        is_active TINYINT NOT NULL DEFAULT 1 COMMENT '是否启用: 1=启用, 0=停用',
        last_run_at DATETIME DEFAULT NULL COMMENT '上次执行时间',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
        INDEX idx_active (is_active),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='壁纸切换计划表'
    `);
    logger.info('切换计划表 schedules 已就绪');

    // ========================================
    // 创建壁纸切换记录表
    // ========================================
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS switch_logs (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '记录ID',
        wallpaper_id INT UNSIGNED NOT NULL COMMENT '被切换的壁纸ID',
        schedule_id INT UNSIGNED DEFAULT NULL COMMENT '触发的计划ID',
        device_ip VARCHAR(45) DEFAULT NULL COMMENT '设备IP',
        device_name VARCHAR(200) DEFAULT NULL COMMENT '设备名称',
        result ENUM('success', 'failed') NOT NULL DEFAULT 'success' COMMENT '切换结果',
        error_message VARCHAR(500) DEFAULT NULL COMMENT '错误信息',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
        INDEX idx_wallpaper (wallpaper_id),
        INDEX idx_schedule (schedule_id),
        INDEX idx_created_at (created_at),
        FOREIGN KEY (wallpaper_id) REFERENCES wallpapers(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='切换记录表'
    `);
    logger.info('切换记录表 switch_logs 已就绪');

    // ========================================
    // 插入默认管理员账户
    // ========================================
    const bcrypt = require('bcryptjs');
    const adminPassword = await bcrypt.hash('admin123', 10);

    await connection.execute(
      `INSERT IGNORE INTO users (username, password, nickname, role) VALUES (?, ?, ?, ?)`,
      ['admin', adminPassword, '超级管理员', 'admin'],
    );
    logger.info('默认管理员已创建（用户名: admin, 密码: admin123）');

    logger.info('========================================');
    logger.info('数据库初始化完成！');
    logger.info(`  数据库: ${config.db.name}`);
    logger.info(`  管理员: admin / admin123`);
    logger.info('========================================');

  } catch (err) {
    logger.error(`数据库初始化失败: ${err.message}`, { stack: err.stack });
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
    process.exit(0);
  }
}

initDatabase();
