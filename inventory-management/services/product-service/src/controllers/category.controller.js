'use strict';
const slugify  = require('slugify');
const Model    = require('../models/category.model');
const ApiResponse = require('../../../../shared/utils/response');

exports.getAll = async (req, res, next) => {
  try {
    const rows = await Model.findAll(req.query.status);
    return ApiResponse.success(res, { categories: rows, total: rows.length });
  } catch (e) { next(e); }
};
exports.getById = async (req, res, next) => {
  try {
    const cat = await Model.findById(req.params.id);
    if (!cat) return ApiResponse.notFound(res, 'Category');
    return ApiResponse.success(res, { category: cat });
  } catch (e) { next(e); }
};
exports.create = async (req, res, next) => {
  try {
    const { name, description, parent_id, image } = req.body;
    const slug = slugify(name, { lower: true, strict: true });
    const existing = await Model.findBySlug(slug);
    if (existing) return ApiResponse.conflict(res, 'Category slug already exists');
    const cat = await Model.create({ name, slug, description, parent_id, image });
    return ApiResponse.created(res, { category: cat });
  } catch (e) { next(e); }
};
exports.update = async (req, res, next) => {
  try {
    const { name, description, parent_id, image, status } = req.body;
    const slug = slugify(name, { lower: true, strict: true });
    const cat  = await Model.update(req.params.id, { name, slug, description, parent_id, image, status });
    return ApiResponse.success(res, { category: cat }, 'Category updated');
  } catch (e) { next(e); }
};
exports.delete = async (req, res, next) => {
  try {
    await Model.delete(req.params.id);
    return ApiResponse.success(res, null, 'Category deleted');
  } catch (e) { next(e); }
};
