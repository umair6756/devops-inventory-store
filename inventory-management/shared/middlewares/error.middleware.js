'use strict';
const ApiResponse = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);
  if (err.code === 'ER_DUP_ENTRY')          return ApiResponse.conflict(res, 'Record already exists');
  if (err.code === 'ER_NO_REFERENCED_ROW_2') return ApiResponse.badRequest(res, 'Referenced resource not found');
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') return ApiResponse.badRequest(res, 'File size exceeds limit');
    return ApiResponse.badRequest(res, err.message);
  }
  if (err.status || err.statusCode) return ApiResponse.error(res, err.message, err.status || err.statusCode);
  const msg = process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message;
  return ApiResponse.error(res, msg, 500);
};

const notFoundHandler = (req, res) =>
  ApiResponse.notFound(res, `Route ${req.method} ${req.originalUrl}`);

module.exports = { errorHandler, notFoundHandler };
