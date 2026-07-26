'use strict';
const OrderModel = require('../models/order.model');
const ApiResponse = require('../../../../shared/utils/response');
const { getPaginationParams, getSortParams } = require('../../../../shared/utils/pagination');

exports.getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPaginationParams(req.query);
    const { sortBy, sortOrder }   = getSortParams(req.query.sortBy, req.query.sortOrder,
      ['order_number','status','total_amount','created_at'], 'created_at');
    const { rows, total } = await OrderModel.findAll({
      page, limit, offset, sortBy, sortOrder,
      search: req.query.search, status: req.query.status, order_type: req.query.order_type,
      warehouse_id: req.query.warehouse_id, payment_status: req.query.payment_status,
    });
    return ApiResponse.success(res, ApiResponse.paginate(rows, total, page, limit));
  } catch (e) { next(e); }
};

exports.getById = async (req, res, next) => {
  try {
    const order = await OrderModel.findById(req.params.id);
    if (!order) return ApiResponse.notFound(res, 'Order');
    const items = await OrderModel.getItems(order.id);
    return ApiResponse.success(res, { order: { ...order, items } });
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const { items, ...orderData } = req.body;
    if (!items || !items.length) return ApiResponse.badRequest(res, 'Order must have at least one item');
    // Calculate totals
    let subtotal = 0;
    items.forEach(item => {
      const lineTotal = item.quantity * item.unit_price * (1 - (item.discount||0)/100);
      item.total_price = parseFloat(lineTotal.toFixed(2));
      subtotal += item.total_price;
    });
    orderData.subtotal     = parseFloat(subtotal.toFixed(2));
    orderData.tax_amount   = parseFloat(((orderData.subtotal * (orderData.tax_rate||0)) / 100).toFixed(2));
    orderData.total_amount = parseFloat((orderData.subtotal + orderData.tax_amount - (orderData.discount_amount||0) + (orderData.shipping_amount||0)).toFixed(2));
    const order = await OrderModel.create(orderData, req.user.id);
    await OrderModel.addItems(order.id, items);
    const full  = await OrderModel.findById(order.id);
    const itemsFull = await OrderModel.getItems(order.id);
    return ApiResponse.created(res, { order: { ...full, items: itemsFull } });
  } catch (e) { next(e); }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const valid = ['pending','confirmed','processing','shipped','delivered','cancelled','returned'];
    if (!valid.includes(status)) return ApiResponse.badRequest(res, 'Invalid status');
    const order = await OrderModel.updateStatus(req.params.id, status);
    return ApiResponse.success(res, { order }, 'Order status updated');
  } catch (e) { next(e); }
};

exports.updatePayment = async (req, res, next) => {
  try {
    const order = await OrderModel.updatePayment(req.params.id, req.body);
    return ApiResponse.success(res, { order }, 'Payment updated');
  } catch (e) { next(e); }
};

exports.delete = async (req, res, next) => {
  try {
    const order = await OrderModel.findById(req.params.id);
    if (!order) return ApiResponse.notFound(res, 'Order');
    if (!['pending','cancelled'].includes(order.status))
      return ApiResponse.badRequest(res, 'Only pending or cancelled orders can be deleted');
    await OrderModel.delete(req.params.id);
    return ApiResponse.success(res, null, 'Order deleted');
  } catch (e) { next(e); }
};
