'use strict';
const bcrypt      = require('bcryptjs');
const UserModel   = require('../models/user.model');
const ApiResponse = require('../../../../shared/utils/response');
const { getPaginationParams, getSortParams } = require('../../../../shared/utils/pagination');

exports.getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPaginationParams(req.query);
    const { sortBy, sortOrder }   = getSortParams(req.query.sortBy, req.query.sortOrder,
      ['name','email','role','status','created_at'], 'created_at');
    const { rows, total } = await UserModel.findAll({
      page, limit, offset, sortBy, sortOrder,
      search: req.query.search, role: req.query.role, status: req.query.status,
    });
    return ApiResponse.success(res, ApiResponse.paginate(rows, total, page, limit));
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return ApiResponse.notFound(res, 'User');
    return ApiResponse.success(res, { user });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { name, email, password, role, phone } = req.body;
    const existing = await UserModel.findByEmail(email);
    if (existing) return ApiResponse.conflict(res, 'Email already registered');
    const hashed = await bcrypt.hash(password, parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12);
    const user = await UserModel.create({ name, email, password: hashed, role, phone });
    return ApiResponse.created(res, { user });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const user = await UserModel.update(req.params.id, req.body);
    if (!user) return ApiResponse.notFound(res, 'User');
    return ApiResponse.success(res, { user }, 'User updated');
  } catch (err) { next(err); }
};

exports.delete = async (req, res, next) => {
  try {
    if (+req.params.id === req.user.id) return ApiResponse.badRequest(res, 'Cannot delete your own account');
    const user = await UserModel.findById(req.params.id);
    if (!user) return ApiResponse.notFound(res, 'User');
    await UserModel.delete(req.params.id);
    return ApiResponse.success(res, null, 'User deleted');
  } catch (err) { next(err); }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    const user = await UserModel.findById(req.params.id);
    if (!user) return ApiResponse.notFound(res, 'User');
    const hashed = await bcrypt.hash(newPassword, parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12);
    await UserModel.updatePassword(user.id, hashed);
    await UserModel.deleteAllUserTokens(user.id);
    return ApiResponse.success(res, null, 'Password reset successfully');
  } catch (err) { next(err); }
};
