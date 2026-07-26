'use strict';
const slugify  = require('slugify');
const Model    = require('../models/product.model');
const ApiResponse = require('../../../../shared/utils/response');
const { getPaginationParams, getSortParams } = require('../../../../shared/utils/pagination');

exports.getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPaginationParams(req.query);
    const { sortBy, sortOrder }   = getSortParams(req.query.sortBy, req.query.sortOrder,
      ['name','sku','cost_price','selling_price','created_at'], 'created_at');
    const { rows, total } = await Model.findAll({
      page, limit, offset, sortBy, sortOrder,
      search: req.query.search, category_id: req.query.category_id,
      supplier_id: req.query.supplier_id, status: req.query.status,
    });
    return ApiResponse.success(res, ApiResponse.paginate(rows, total, page, limit));
  } catch (e) { next(e); }
};

exports.getById = async (req, res, next) => {
  try {
    const product = await Model.findById(req.params.id);
    if (!product) return ApiResponse.notFound(res, 'Product');
    const images  = await Model.getImages(product.id);
    return ApiResponse.success(res, { product: { ...product, images } });
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const data = req.body;
    const existing = await Model.findBySku(data.sku);
    if (existing) return ApiResponse.conflict(res, 'SKU already exists');
    if (data.barcode) {
      const barcodeExists = await Model.findByBarcode(data.barcode);
      if (barcodeExists) return ApiResponse.conflict(res, 'Barcode already exists');
    }
    data.slug = slugify(data.name, { lower: true, strict: true });
    const product = await Model.create(data, req.user.id);
    return ApiResponse.created(res, { product });
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const data = req.body;
    if (data.name) data.slug = slugify(data.name, { lower: true, strict: true });
    const product = await Model.update(req.params.id, data);
    return ApiResponse.success(res, { product }, 'Product updated');
  } catch (e) { next(e); }
};

exports.delete = async (req, res, next) => {
  try {
    const product = await Model.findById(req.params.id);
    if (!product) return ApiResponse.notFound(res, 'Product');
    await Model.delete(req.params.id);
    return ApiResponse.success(res, null, 'Product deleted');
  } catch (e) { next(e); }
};

exports.addImage = async (req, res, next) => {
  try {
    const product = await Model.findById(req.params.id);
    if (!product) return ApiResponse.notFound(res, 'Product');
    const image = await Model.addImage(req.params.id, req.body);
    return ApiResponse.created(res, { image });
  } catch (e) { next(e); }
};

exports.deleteImage = async (req, res, next) => {
  try {
    await Model.deleteImage(req.params.imageId);
    return ApiResponse.success(res, null, 'Image deleted');
  } catch (e) { next(e); }
};

exports.getLowStock = async (req, res, next) => {
  try {
    const threshold = parseInt(req.query.threshold) || parseInt(process.env.LOW_STOCK_THRESHOLD) || 10;
    const rows = await Model.getLowStock(threshold);
    return ApiResponse.success(res, { products: rows, total: rows.length });
  } catch (e) { next(e); }
};
