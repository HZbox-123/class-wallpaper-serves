/**
 * Class Wallpaper - 测试辅助工具
 * 提供数据库 Mock、测试数据工厂等
 */

// =========================================
// Mock 数据库模块
// =========================================
const mockDb = {
  query: jest.fn(),
  queryOne: jest.fn(),
  insert: jest.fn(),
  execute: jest.fn(),
};

/**
 * 设置所有 Mock 的默认实现
 */
function setupDefaultMocks() {
  mockDb.query.mockResolvedValue([]);
  mockDb.queryOne.mockResolvedValue(null);
  mockDb.insert.mockResolvedValue({ insertId: 1 });
  mockDb.execute.mockResolvedValue({ affectedRows: 1 });
}

/**
 * 模拟数据库模块（在测试文件 beforeEach 中调用）
 */
function mockDatabase() {
  jest.mock('../src/config/db', () => mockDb);
}

// =========================================
// 测试数据工厂
// =========================================
const factories = {
  /**
   * 创建一个模拟的用户对象
   */
  user(overrides = {}) {
    return {
      id: 1,
      username: 'testuser',
      password: '$2a$10$hashedpassword',
      nickname: '测试用户',
      avatar: null,
      role: 'student',
      class_name: '三年级一班',
      status: 1,
      created_at: '2025-01-01 08:00:00',
      updated_at: '2025-01-01 08:00:00',
      ...overrides,
    };
  },

  /**
   * 创建一个模拟的管理员对象
   */
  admin(overrides = {}) {
    return this.user({
      id: 2,
      username: 'admin',
      nickname: '超级管理员',
      role: 'admin',
      class_name: null,
      ...overrides,
    });
  },

  /**
   * 创建一个模拟的壁纸对象
   */
  wallpaper(overrides = {}) {
    return {
      id: 1,
      title: '测试壁纸',
      description: '一张测试用的壁纸',
      file_url: 'https://cos.example.com/wallpapers/test.jpg',
      file_key: 'wallpapers/test.jpg',
      file_size: 102400,
      width: 1920,
      height: 1080,
      category_id: 1,
      category_name: '风景',
      uploader_id: 2,
      uploader_name: '超级管理员',
      status: 'approved',
      reason: null,
      reviewer_id: 2,
      reviewed_at: '2025-01-01 08:00:00',
      download_count: 10,
      created_at: '2025-01-01 08:00:00',
      updated_at: '2025-01-01 08:00:00',
      ...overrides,
    };
  },

  /**
   * 创建一个模拟的分类对象
   */
  category(overrides = {}) {
    return {
      id: 1,
      name: '风景',
      description: '自然风景壁纸',
      sort_order: 1,
      status: 1,
      created_at: '2025-01-01 08:00:00',
      updated_at: '2025-01-01 08:00:00',
      ...overrides,
    };
  },

  /**
   * 创建一个模拟的切换计划
   */
  schedule(overrides = {}) {
    return {
      id: 1,
      name: '每日更新',
      type: 'daily',
      interval_minutes: null,
      week_day: null,
      time: '08:00:00',
      category_id: null,
      category_name: null,
      is_active: 1,
      last_run_at: null,
      created_at: '2025-01-01 08:00:00',
      updated_at: '2025-01-01 08:00:00',
      ...overrides,
    };
  },
};

// 导出 jest 供测试文件使用
const { jest } = require('@jest/globals');

module.exports = {
  jest,
  mockDb,
  setupDefaultMocks,
  mockDatabase,
  factories,
};
