/**
 * Class Wallpaper - 认证服务单元测试
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Mock 数据库模块
const mockDb = {
  query: jest.fn(),
  queryOne: jest.fn(),
  insert: jest.fn(),
  execute: jest.fn(),
};
jest.mock('../../src/config/db', () => mockDb);

// Mock 配置
jest.mock('../../src/config', () => ({
  jwt: {
    secret: 'test-jwt-secret',
    expiresIn: '7d',
  },
}));

const AuthService = require('../../src/services/authService');
const { AppError } = require('../../src/middleware/errorHandler');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register()', () => {
    it('应成功注册新用户', async () => {
      // 用户名不存在
      mockDb.queryOne.mockResolvedValueOnce(null); // findByUsername
      // 插入成功
      mockDb.insert.mockResolvedValueOnce({ insertId: 3 });
      // 返回用户信息
      mockDb.queryOne.mockResolvedValueOnce({
        id: 3, username: 'newuser', nickname: '新用户', role: 'student',
      });

      const result = await AuthService.register({
        username: 'newuser',
        password: '123456',
        nickname: '新用户',
      });

      expect(result.user.username).toBe('newuser');
      expect(result.token).toBeDefined();
      // Token 应包含用户信息
      const decoded = jwt.verify(result.token, 'test-jwt-secret');
      expect(decoded.id).toBe(3);
    });

    it('用户名已存在时应抛出 409', async () => {
      mockDb.queryOne.mockResolvedValueOnce({ id: 1, username: 'existing' });

      await expect(AuthService.register({
        username: 'existing',
        password: '123456',
      })).rejects.toThrow(AppError);

      await expect(AuthService.register({
        username: 'existing',
        password: '123456',
      })).rejects.toMatchObject({ statusCode: 409 });
    });

    it('密码过短时应抛出 400', async () => {
      await expect(AuthService.register({
        username: 'user',
        password: '123',
      })).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  describe('login()', () => {
    const mockUser = {
      id: 1,
      username: 'testuser',
      password: bcrypt.hashSync('correct-password', 10),
      nickname: '测试用户',
      role: 'student',
      status: 1,
    };

    it('应成功登录', async () => {
      mockDb.queryOne.mockResolvedValueOnce(mockUser);

      const result = await AuthService.login('testuser', 'correct-password');

      expect(result.user.username).toBe('testuser');
      expect(result.token).toBeDefined();
    });

    it('用户名错误时应抛出 401', async () => {
      mockDb.queryOne.mockResolvedValueOnce(null);

      await expect(AuthService.login('wrong', 'pass'))
        .rejects.toMatchObject({ statusCode: 401 });
    });

    it('密码错误时应抛出 401', async () => {
      mockDb.queryOne.mockResolvedValueOnce(mockUser);

      await expect(AuthService.login('testuser', 'wrong-password'))
        .rejects.toMatchObject({ statusCode: 401 });
    });

    it('禁用账号应抛出 403', async () => {
      mockDb.queryOne.mockResolvedValueOnce({ ...mockUser, status: 0 });

      await expect(AuthService.login('testuser', 'correct-password'))
        .rejects.toMatchObject({ statusCode: 403 });
    });
  });
});
