/**
 * Class Wallpaper - 统一响应工具
 * 封装成功/失败响应的格式，确保全局一致的 API 响应结构
 */

/**
 * 成功响应
 * @param {Object} res - Express 响应对象
 * @param {Object} data - 响应数据
 * @param {string} message - 成功消息
 * @param {number} statusCode - HTTP 状态码
 */
function success(res, data = null, message = '操作成功', statusCode = 200) {
  return res.status(statusCode).json({
    code: 0,
    message,
    data,
  });
}

/**
 * 分页成功响应
 * @param {Object} res - Express 响应对象
 * @param {Array} list - 数据列表
 * @param {Object} pagination - 分页信息
 */
function paginated(res, list, pagination) {
  return res.status(200).json({
    code: 0,
    message: '查询成功',
    data: {
      list,
      pagination: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        total: pagination.total,
        totalPages: Math.ceil(pagination.total / pagination.pageSize),
      },
    },
  });
}

/**
 * 错误响应
 * @param {Object} res - Express 响应对象
 * @param {string} message - 错误消息
 * @param {number} statusCode - HTTP 状态码
 * @param {*} errors - 额外的错误详细信息
 */
function fail(res, message = '操作失败', statusCode = 400, errors = null) {
  const body = {
    code: statusCode,
    message,
  };
  if (errors) {
    body.errors = errors;
  }
  return res.status(statusCode).json(body);
}

module.exports = { success, paginated, fail };
