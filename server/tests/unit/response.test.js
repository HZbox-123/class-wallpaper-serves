/**
 * Class Wallpaper - 响应工具单元测试
 */

const httpMocks = require('node-mocks-http');
const { success, paginated, fail } = require('../../src/utils/response');

// 手动模拟 res 对象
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

describe('响应工具 response.js', () => {
  describe('success()', () => {
    it('应返回 200 + code:0 的 JSON', () => {
      const res = createMockRes();
      success(res, { id: 1 }, '操作成功');

      expect(res._status).toBe(200);
      expect(res._body).toEqual({
        code: 0,
        message: '操作成功',
        data: { id: 1 },
      });
    });

    it('应在无 data 时返回 null', () => {
      const res = createMockRes();
      success(res, null, '成功');

      expect(res._body.data).toBeNull();
    });

    it('应支持自定义状态码', () => {
      const res = createMockRes();
      success(res, null, '创建成功', 201);

      expect(res._status).toBe(201);
    });

    it('应使用默认消息', () => {
      const res = createMockRes();
      success(res);

      expect(res._body.message).toBe('操作成功');
    });
  });

  describe('paginated()', () => {
    it('应返回分页格式', () => {
      const res = createMockRes();
      const list = [{ id: 1 }];
      paginated(res, list, { page: 1, pageSize: 20, total: 50 });

      expect(res._status).toBe(200);
      expect(res._body.code).toBe(0);
      expect(res._body.data.list).toEqual(list);
      expect(res._body.data.pagination).toEqual({
        page: 1,
        pageSize: 20,
        total: 50,
        totalPages: 3,
      });
    });

    it('应正确处理 total=0', () => {
      const res = createMockRes();
      paginated(res, [], { page: 1, pageSize: 20, total: 0 });

      expect(res._body.data.pagination.totalPages).toBe(0);
    });
  });

  describe('fail()', () => {
    it('应返回错误格式', () => {
      const res = createMockRes();
      fail(res, '参数错误', 400);

      expect(res._status).toBe(400);
      expect(res._body).toEqual({
        code: 400,
        message: '参数错误',
      });
    });

    it('应包含错误详细信息', () => {
      const res = createMockRes();
      fail(res, '验证失败', 422, { name: '名称不能为空' });

      expect(res._body.errors).toEqual({ name: '名称不能为空' });
    });
  });
});
