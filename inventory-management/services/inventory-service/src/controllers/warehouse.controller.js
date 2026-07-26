'use strict';
const Model    = require('../models/warehouse.model');
const ApiResponse = require('../../../../shared/utils/response');

exports.getAll    = async (req, res, next) => { try { return ApiResponse.success(res, { warehouses: await Model.findAll() }); } catch(e){next(e);} };
exports.getById   = async (req, res, next) => { try { const w=await Model.findById(req.params.id); if(!w)return ApiResponse.notFound(res,'Warehouse'); return ApiResponse.success(res,{warehouse:w}); } catch(e){next(e);} };
exports.create    = async (req, res, next) => { try { const existing=await Model.findByCode(req.body.code); if(existing)return ApiResponse.conflict(res,'Warehouse code already exists'); const w=await Model.create(req.body); return ApiResponse.created(res,{warehouse:w}); } catch(e){next(e);} };
exports.update    = async (req, res, next) => { try { const w=await Model.update(req.params.id,req.body); return ApiResponse.success(res,{warehouse:w},'Updated'); } catch(e){next(e);} };
exports.delete    = async (req, res, next) => { try { await Model.delete(req.params.id); return ApiResponse.success(res,null,'Deleted'); } catch(e){next(e);} };
