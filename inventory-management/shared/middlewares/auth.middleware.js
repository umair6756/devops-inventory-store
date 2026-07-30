'use strict';
const jwt         = require('jsonwebtoken');
const ApiResponse = require('../utils/response');

const authenticate = (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer '))
      return ApiResponse.unauthorized(res, 'Access token is required');
    const decoded = jwt.verify(header.substring(7), process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') return ApiResponse.unauthorized(res, 'Token has expired');
    return ApiResponse.unauthorized(res, 'Invalid token');
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return ApiResponse.unauthorized(res, 'Authentication required');
  if (!roles.includes(req.user.role))
    return ApiResponse.forbidden(res, `Required role: ${roles.join(' or ')}`);
  next();
};

const adminOnly      = (req, res, next) => authorize('admin')(req, res, next);
const managerOrAdmin = (req, res, next) => authorize('admin', 'manager')(req, res, next);

module.exports = { authenticate, authorize, adminOnly, managerOrAdmin };
