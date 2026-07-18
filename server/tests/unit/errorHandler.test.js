/**
 * Class Wallpaper - 异常处理单元测试
 */

const { AppError, errorHandler } = require('../../src/middleware/errorHandler');

function createMockReq(path = '/api/test') {
  return {
    method: 'GET',
    originalUrl: path,
    body: {},
    query: {},
  };
}

function createMockRes() {
  return {
    _status: 200,
    _body: null,
    status(code) {
      this._status = code;
      return this;
    },
    json(data) {
      this._body = data;
      return this;
    },
  };
}

// mock logger
jest.mock('../../src/utils/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
  getRequestContext: jest.fn(() => ({})),
}));

// mock config
jest.mock('../../src/config', () => ({
  isDev: false,
  isProd: true,
}));

describe('AppError 类', () => {
  it('应创建业务异常', () => {
    const err = new AppError('测试错误', 400);

    expect(err.message).toBe('测试错误');
    expect(err.statusCode).toBe(400);
    expect(err.isOperational).toBe(true);
    expect(err.details).toBeNull();
  });

  it('应包含自定义详细信息', () => {
    const err = new AppError('验证失败', 422, { field: 'name' });

    expect(err.details).toEqual({ field: 'name' });
  });
});

describe('errorHandler 中间件', () => {
  it('应处理 AppError 业务异常', () => {
    const err = new AppError('用户不存在', 404);
    const req = createMockReq();
    const res = createMockRes();
    const next = jest.fn();

    errorHandler(err, req, res, next);

    expect(res._status).toBe(404);
    expect(res._body).toEqual({
      code: 404,
      message: '用户不存在',
      errors: null,
    });
  });

  it('应处理 JWT 错误', () => {
    const err = new Error('jwt malformed');
    err.name = 'JsonWebTokenError';
    const req = createMockReq();
    const res = createMockRes();
    const next = jest.fn();

    errorHandler(err, req, res, next);

    expect(res._status).toBe(401);
    expect(res._body.message).toBe('认证失败，请重新登录');
  });

  it('应处理 Token 过期', () => {
    const err = new Error('jwt expired');
    err.name = 'TokenExpiredError';
    const req = createMockReq();
    const res = createMockRes();
    const next = jest.fn();

    errorHandler(err, req, res, next);

    expect(res._status).toBe(401);
    expect(res._body.message).toBe('登录已过期，请重新登录');
  });

  it('生产环境不应暴露错误详情', () => {
    const err = new Error('数据库连接失败');
    const req = createMockReq();
    const res = createMockRes();
    const next = jest.fn();

    errorHandler(err, req, res, next);

    expect(res._status).toBe(500);
    expect(res._body.message).toBe('服务器内部错误');
    expect(res._body.stack).toBeUndefined();
  });

  it('应处理请求体过大错误', () => {
    const err = new Error('request entity too large');
    err.type = 'entity.too.large';
    const req = createMockReq();
    const res = createMockRes();
    const next = jest.fn();

    errorHandler(err, req, res, next);

    expect(res._status).toBe(413);
    expect(res._body.message).toBe('上传文件过大');
  });
});
