'use strict';
const bcrypt      = require('bcryptjs');
const jwt         = require('jsonwebtoken');
const UserModel   = require('../models/user.model');
const ApiResponse = require('../../../../shared/utils/response');
const createLogger = require('../../../../shared/utils/logger');
const logger      = createLogger('AUTH-SERVICE');

const generateTokens = (user) => {
  const payload = { id: user.id, uuid: user.uuid, email: user.email, role: user.role, name: user.name };
  const accessToken  = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });
  const refreshToken = jwt.sign({ id: user.id }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' });
  return { accessToken, refreshToken };
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, phone } = req.body;
    const existing = await UserModel.findByEmail(email);
    if (existing) return ApiResponse.conflict(res, 'Email already registered');
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const hashed = await bcrypt.hash(password, saltRounds);
    const user   = await UserModel.create({ name, email, password: hashed, role, phone });
    logger.info(`User registered: ${email}`);
    return ApiResponse.created(res, { user }, 'User registered successfully');
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await UserModel.findByEmail(email);
    if (!user) return ApiResponse.unauthorized(res, 'Invalid credentials');
    if (user.status !== 'active') return ApiResponse.unauthorized(res, 'Account is not active');
    const match = await bcrypt.compare(password, user.password);
    if (!match) return ApiResponse.unauthorized(res, 'Invalid credentials');
    const { accessToken, refreshToken } = generateTokens(user);
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    await UserModel.saveRefreshToken(user.id, refreshToken, expiresAt);
    await UserModel.updateLastLogin(user.id);
    const { password: _, ...safeUser } = user;
    logger.info(`Login: ${email}`);
    return ApiResponse.success(res, { user: safeUser, accessToken, refreshToken }, 'Login successful');
  } catch (err) { next(err); }
};

exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return ApiResponse.badRequest(res, 'Refresh token required');
    const stored = await UserModel.findRefreshToken(refreshToken);
    if (!stored) return ApiResponse.unauthorized(res, 'Invalid or expired refresh token');
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await UserModel.findById(decoded.id);
    if (!user || user.status !== 'active') return ApiResponse.unauthorized(res, 'User not found or inactive');
    const { accessToken, refreshToken: newRefresh } = generateTokens(user);
    await UserModel.deleteRefreshToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    await UserModel.saveRefreshToken(user.id, newRefresh, expiresAt);
    return ApiResponse.success(res, { accessToken, refreshToken: newRefresh }, 'Token refreshed');
  } catch (err) { next(err); }
};

exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) await UserModel.deleteRefreshToken(refreshToken);
    return ApiResponse.success(res, null, 'Logged out successfully');
  } catch (err) { next(err); }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.user.id);
    if (!user) return ApiResponse.notFound(res, 'User');
    return ApiResponse.success(res, { user });
  } catch (err) { next(err); }
};

exports.updateMe = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = await UserModel.update(req.user.id, { name, phone });
    return ApiResponse.success(res, { user }, 'Profile updated');
  } catch (err) { next(err); }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await UserModel.findByEmail(req.user.email);
    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return ApiResponse.badRequest(res, 'Current password is incorrect');
    const hashed = await bcrypt.hash(newPassword, parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12);
    await UserModel.updatePassword(user.id, hashed);
    await UserModel.deleteAllUserTokens(user.id);
    return ApiResponse.success(res, null, 'Password changed. Please login again.');
  } catch (err) { next(err); }
};
