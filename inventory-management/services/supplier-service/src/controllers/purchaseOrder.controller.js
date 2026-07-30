'use strict';
const Model    = require('../models/purchaseOrder.model');
const ApiResponse = require('../../../../shared/utils/response');
const { getPaginationParams, getSortParams } = require('../../../../shared/utils/pagination');

exports.getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPaginationParams(req.query);
    const { sortBy, sortOrder }   = getSortParams(req.query.sortBy, req.query.sortOrder, ['po_number','status','total_amount','created_at'], 'created_at');
    const { rows, total } = await Model.findAll({ page, limit, offset, sortBy, sortOrder,
      search: req.query.search, supplier_id: req.query.supplier_id, status: req.query.status, warehouse_id: req.query.warehouse_id });
    return ApiResponse.success(res, ApiResponse.paginate(rows, total, page, limit));
  } catch (e) { next(e); }
};

exports.getById = async (req, res, next) => {
  try {
    const po = await Model.findById(req.params.id);
    if (!po) return ApiResponse.notFound(res, 'Purchase Order');
    const items = await Model.getItems(po.id);
    return ApiResponse.success(res, { purchase_order: { ...po, items } });
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const po = await Model.create(req.body, req.user.id);
    return ApiResponse.created(res, { purchase_order: po });
  } catch (e) { next(e); }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const po = await Model.updateStatus(req.params.id, req.body.status);
    return ApiResponse.success(res, { purchase_order: po }, 'Status updated');
  } catch (e) { next(e); }
};

exports.delete = async (req, res, next) => {
  try {
    await Model.delete(req.params.id);
    return ApiResponse.success(res, null, 'Purchase order deleted');
  } catch (e) { next(e); }
};
