/**
 * Class Wallpaper - 认证 API 集成测试
 * 测试 /api/auth 和 /api/users 端点
 */

const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Mock 数据库
jest.mock('../../src/config/db', () => {
  const mockDb = {
    query: jest.fn(),
    queryOne: jest.fn(),
    insert: jest.fn(),
    execute: jest.fn(),
    getPool: jest.fn(),
    closePool: jest.fn(),
  };
  return mockDb;
});

jest.mock('../../src/utils/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
  getRequestContext: jest.fn(() => ({})),
}));

const db = require('../../src/config/db');

describe('认证 API', () => {
  let app;

  beforeAll(async () => {
    // 动态导入 app（避免在模块加载时就连接数据库）
    app = require('../../src/app');
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('应注册新用户并返回 token', async () => {
      // 用户名不存在
      db.queryOne.mockResolvedValueOnce(null);
      // 插入成功
      db.insert.mockResolvedValueOnce({ insertId: 5 });
      // 返回用户
      db.queryOne.mockResolvedValueOnce({
        id: 5, username: 'newstudent', nickname: '新同学', role: 'student',
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'newstudent', password: '123456', nickname: '新同学' })
        .expect(201);

      expect(res.body.code).toBe(0);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.username).toBe('newstudent');
    });

    it('缺少参数时应返回 400', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({})
        .expect(400);

      expect(res.body.code).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    const hashedPwd = bcrypt.hashSync('pass123', 10);

    it('应成功登录并返回 token', async () => {
      db.queryOne.mockResolvedValueOnce({
        id: 1, username: 'admin', password: hashedPwd,
        nickname: 'Admin', role: 'admin', status: 1,
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'admin', password: 'pass123' })
        .expect(200);

      expect(res.body.code).toBe(0);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.role).toBe('admin');
    });

    it('密码错误应返回 401', async () => {
      db.queryOne.mockResolvedValueOnce({
        id: 1, username: 'admin', password: hashedPwd, status: 1,
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'admin', password: 'wrong' })
        .expect(401);

      expect(res.body.code).toBe(401);
    });

    it('禁用账号应返回 403', async () => {
      db.queryOne.mockResolvedValueOnce({
        id: 2, username: 'disabled', password: hashedPwd, status: 0,
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'disabled', password: 'pass123' })
        .expect(403);
    });
  });

  describe('GET /api/auth/userinfo', () => {
    it('未登录时应返回 401', async () => {
      const res = await request(app)
        .get('/api/auth/userinfo')
        .expect(401);
    });

    it('有效 token 时应返回用户信息', async () => {
      const token = jwt.sign(
        { id: 1, username: 'admin', role: 'admin' },
        'test-jwt-secret',
      );

      db.queryOne.mockResolvedValueOnce({
        id: 1, username: 'admin', nickname: 'Admin', role: 'admin',
      });

      const res = await request(app)
        .get('/api/auth/userinfo')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.data.username).toBe('admin');
    });
  });
});
