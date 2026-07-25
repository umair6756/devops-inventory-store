'use strict';
class ApiResponse {
  static success(res, data = null, message = 'Success', statusCode = 200) {
    const body = { success: true, statusCode, message, timestamp: new Date().toISOString() };
    if (data !== null && data !== undefined) {
      if (data && typeof data === 'object' && 'items' in data && 'pagination' in data) {
        body.data = data.items; body.pagination = data.pagination;
      } else { body.data = data; }
    }
    return res.status(statusCode).json(body);
  }
  static created(res, data = null, message = 'Created successfully') {
    return this.success(res, data, message, 201);
  }
  static error(res, message = 'Internal Server Error', statusCode = 500, errors = null) {
    const body = { success: false, statusCode, message, timestamp: new Date().toISOString() };
    if (errors) body.errors = errors;
    return res.status(statusCode).json(body);
  }
  static notFound(res, resource = 'Resource')   { return this.error(res, `${resource} not found`, 404); }
  static unauthorized(res, msg = 'Unauthorized') { return this.error(res, msg, 401); }
  static forbidden(res, msg = 'Forbidden')       { return this.error(res, msg, 403); }
  static badRequest(res, msg = 'Bad request', errors = null) { return this.error(res, msg, 400, errors); }
  static conflict(res, msg = 'Already exists')   { return this.error(res, msg, 409); }
  static paginate(items, total, page, limit) {
    const totalPages = Math.ceil(total / limit);
    return { items, pagination: { total, page: +page, limit: +limit, totalPages,
      hasNextPage: page < totalPages, hasPrevPage: page > 1 } };
  }
}
module.exports = ApiResponse;
