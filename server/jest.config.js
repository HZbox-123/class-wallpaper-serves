/**
 * Class Wallpaper - Jest 测试配置文件
 */

module.exports = {
  // 测试环境
  testEnvironment: 'node',

  // 测试文件匹配模式
  testMatch: [
    '**/tests/**/*.test.js',
    '**/tests/**/*.spec.js',
  ],

  // 测试覆盖率收集
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/app.js',
    '!src/config/**',
    '!src/**/*.init.js',
  ],

  // 覆盖率报告目录
  coverageDirectory: 'coverage',

  // 覆盖率阈值
  coverageThreshold: {
    global: {
      statements: 60,
      branches: 50,
      functions: 60,
      lines: 60,
    },
  },

  // 每个测试文件执行前运行的设置文件
  setupFilesAfterSetup: [],

  // 测试超时时间（秒）
  testTimeout: 30000,

  // 详细输出
  verbose: true,
};
