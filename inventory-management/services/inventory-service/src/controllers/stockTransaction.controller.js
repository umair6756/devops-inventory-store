'use strict';
const Model    = require('../models/stockTransaction.model');
const ApiResponse = require('../../../../shared/utils/response');
const { getPaginationParams, getSortParams } = require('../../../../shared/utils/pagination');

exports.getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPaginationParams(req.query);
    const { sortBy, sortOrder }   = getSortParams(req.query.sortBy, req.query.sortOrder, ['created_at','type'], 'created_at');
    const { rows, total } = await Model.findAll({ page, limit, offset, sortBy, sortOrder,
      search: req.query.search, product_id: req.query.product_id,
      warehouse_id: req.query.warehouse_id, type: req.query.type });
    return ApiResponse.success(res, ApiResponse.paginate(rows, total, page, limit));
  } catch (e) { next(e); }
};
