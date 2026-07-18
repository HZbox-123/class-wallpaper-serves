/**
 * Class Wallpaper - JWT 认证中间件
 * 验证请求中的 Bearer Token，将用户信息注入 req.user
 * 支持按角色鉴权（admin 等）
 */

const jwt = require('jsonwebtoken');
const config = require('../config');
const { fail } = require('../utils/response');

/**
 * 验证 Token 中间件
 * 从 Authorization header 中提取并校验 JWT Token
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return fail(res, '未提供认证令牌', 401);
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    // 将用户信息注入到请求对象
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return fail(res, '登录已过期，请重新登录', 401);
    }
    return fail(res, '无效的认证令牌', 401);
  }
}

/**
 * 可选认证中间件
 * 有 Token 则解析，无 Token 则放行（用于公开但可感知用户身份的接口）
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
    };
  } catch (_err) {
    // Token 无效也放行
  }

  next();
}

/**
 * 管理员鉴权中间件
 * 必须在 authenticate 之后使用
 */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return fail(res, '未认证', 401);
  }

  if (req.user.role !== 'admin') {
    return fail(res, '权限不足，需要管理员权限', 403);
  }

  next();
}

module.exports = { authenticate, optionalAuth, requireAdmin };
