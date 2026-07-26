'use strict';
const InventoryModel    = require('../models/inventory.model');
const StockTxnModel     = require('../models/stockTransaction.model');
const ApiResponse       = require('../../../../shared/utils/response');
const { getPaginationParams, getSortParams } = require('../../../../shared/utils/pagination');
const db = require('../../../../shared/database/connection');

exports.getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPaginationParams(req.query);
    const { sortBy, sortOrder }   = getSortParams(req.query.sortBy, req.query.sortOrder,
      ['quantity_on_hand','product_name','created_at'], 'product_name');
    const { rows, total } = await InventoryModel.findAll({
      page, limit, offset, sortBy, sortOrder,
      search: req.query.search, warehouse_id: req.query.warehouse_id, low_stock: req.query.low_stock,
    });
    return ApiResponse.success(res, ApiResponse.paginate(rows, total, page, limit));
  } catch (e) { next(e); }
};

exports.getByProduct = async (req, res, next) => {
  try {
    const rows = await InventoryModel.findByProduct(req.params.productId, req.query.warehouse_id);
    return ApiResponse.success(res, { inventory: rows });
  } catch (e) { next(e); }
};

exports.addStock = async (req, res, next) => {
  try {
    const { product_id, warehouse_id, quantity, unit_cost, notes, type } = req.body;
    if (quantity <= 0) return ApiResponse.badRequest(res, 'Quantity must be positive');
    await db.transaction(async (conn) => {
      await InventoryModel.upsertStock(product_id, warehouse_id, quantity, conn);
      await StockTxnModel.create({ product_id, warehouse_id, type: type || 'purchase', quantity, unit_cost, notes }, req.user.id, conn);
    });
    const inv = await InventoryModel.findOne(product_id, warehouse_id);
    return ApiResponse.success(res, { inventory: inv }, 'Stock added successfully');
  } catch (e) { next(e); }
};

exports.removeStock = async (req, res, next) => {
  try {
    const { product_id, warehouse_id, quantity, notes, type } = req.body;
    if (quantity <= 0) return ApiResponse.badRequest(res, 'Quantity must be positive');
    const inv = await InventoryModel.findOne(product_id, warehouse_id);
    if (!inv || inv.quantity_on_hand < quantity)
      return ApiResponse.badRequest(res, `Insufficient stock. Available: ${inv ? inv.quantity_on_hand : 0}`);
    await db.transaction(async (conn) => {
      await InventoryModel.upsertStock(product_id, warehouse_id, -quantity, conn);
      await StockTxnModel.create({ product_id, warehouse_id, type: type || 'sale', quantity: -quantity, notes }, req.user.id, conn);
    });
    const updated = await InventoryModel.findOne(product_id, warehouse_id);
    return ApiResponse.success(res, { inventory: updated }, 'Stock removed successfully');
  } catch (e) { next(e); }
};

exports.adjustStock = async (req, res, next) => {
  try {
    const { product_id, warehouse_id, new_quantity, notes } = req.body;
    const inv = await InventoryModel.findOne(product_id, warehouse_id);
    const diff = new_quantity - (inv ? inv.quantity_on_hand : 0);
    await db.transaction(async (conn) => {
      await InventoryModel.adjustStock(product_id, warehouse_id, new_quantity, conn);
      await StockTxnModel.create({ product_id, warehouse_id, type: 'adjustment', quantity: diff, notes }, req.user.id, conn);
    });
    const updated = await InventoryModel.findOne(product_id, warehouse_id);
    return ApiResponse.success(res, { inventory: updated }, 'Stock adjusted');
  } catch (e) { next(e); }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const inv = await InventoryModel.updateSettings(req.params.productId, req.params.warehouseId, req.body);
    return ApiResponse.success(res, { inventory: inv }, 'Settings updated');
  } catch (e) { next(e); }
};
