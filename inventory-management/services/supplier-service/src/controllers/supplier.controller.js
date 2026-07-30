'use strict';
const Model    = require('../models/supplier.model');
const ApiResponse = require('../../../../shared/utils/response');
const { getPaginationParams, getSortParams } = require('../../../../shared/utils/pagination');

exports.getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPaginationParams(req.query);
    const { sortBy, sortOrder }   = getSortParams(req.query.sortBy, req.query.sortOrder, ['company_name','code','created_at'], 'company_name');
    const { rows, total } = await Model.findAll({ page, limit, offset, sortBy, sortOrder, search: req.query.search, status: req.query.status });
    return ApiResponse.success(res, ApiResponse.paginate(rows, total, page, limit));
  } catch (e) { next(e); }
};

exports.getById = async (req, res, next) => {
  try {
    const supplier = await Model.findById(req.params.id);
    if (!supplier) return ApiResponse.notFound(res, 'Supplier');
    const history = await Model.getPurchaseHistory(supplier.id);
    return ApiResponse.success(res, { supplier: { ...supplier, purchase_history: history } });
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    if (await Model.findByCode(req.body.code)) return ApiResponse.conflict(res, 'Supplier code already exists');
    if (await Model.findByEmail(req.body.email)) return ApiResponse.conflict(res, 'Email already registered');
    const supplier = await Model.create(req.body, req.user.id);
    return ApiResponse.created(res, { supplier });
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const supplier = await Model.update(req.params.id, req.body);
    return ApiResponse.success(res, { supplier }, 'Supplier updated');
  } catch (e) { next(e); }
};

exports.delete = async (req, res, next) => {
  try {
    await Model.delete(req.params.id);
    return ApiResponse.success(res, null, 'Supplier deleted');
  } catch (e) { next(e); }
};
