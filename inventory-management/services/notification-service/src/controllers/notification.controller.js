'use strict';
const Model    = require('../models/notification.model');
const { sendEmail } = require('../utils/mailer');
const ApiResponse = require('../../../../shared/utils/response');
const { getPaginationParams } = require('../../../../shared/utils/pagination');

exports.getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPaginationParams(req.query);
    const { rows, total } = await Model.findAll({ user_id: req.user.id, is_read: req.query.is_read, page, limit, offset });
    return ApiResponse.success(res, ApiResponse.paginate(rows, total, page, limit));
  } catch (e) { next(e); }
};

exports.getUnreadCount = async (req, res, next) => {
  try {
    const result = await Model.countUnread(req.user.id);
    return ApiResponse.success(res, { count: result.count });
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const notif = await Model.create(req.body);
    return ApiResponse.created(res, { notification: notif });
  } catch (e) { next(e); }
};

exports.markRead = async (req, res, next) => {
  try {
    await Model.markRead(req.params.id, req.user.id);
    return ApiResponse.success(res, null, 'Marked as read');
  } catch (e) { next(e); }
};

exports.markAllRead = async (req, res, next) => {
  try {
    await Model.markAllRead(req.user.id);
    return ApiResponse.success(res, null, 'All notifications marked as read');
  } catch (e) { next(e); }
};

exports.delete = async (req, res, next) => {
  try {
    await Model.delete(req.params.id);
    return ApiResponse.success(res, null, 'Notification deleted');
  } catch (e) { next(e); }
};

exports.sendEmail = async (req, res, next) => {
  try {
    const { to, subject, html, text } = req.body;
    const info = await sendEmail({ to, subject, html, text });
    return ApiResponse.success(res, { messageId: info.messageId }, 'Email sent');
  } catch (e) { next(e); }
};

exports.sendLowStockAlert = async (req, res, next) => {
  try {
    const { products } = req.body;
    const notifs = [];
    for (const p of products) {
      const n = await Model.create({
        type: 'warning', category: 'low_stock',
        title: `Low Stock Alert: ${p.name}`,
        message: `${p.name} (SKU: ${p.sku}) has only ${p.total_stock} units remaining.`,
        data: p,
      });
      notifs.push(n);
    }
    return ApiResponse.success(res, { notifications: notifs }, 'Low stock alerts sent');
  } catch (e) { next(e); }
};
