'use strict';
const { body, validationResult } = require('express-validator');
const ApiResponse = require('../../../../shared/utils/response');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return ApiResponse.badRequest(res, 'Validation failed', errors.array().map(e => ({ field: e.path, message: e.msg })));
  next();
};

const productRules = [
  body('sku').trim().notEmpty().withMessage('SKU is required').isLength({ max: 50 }),
  body('name').trim().notEmpty().withMessage('Product name is required').isLength({ min: 2, max: 200 }),
  body('category_id').isInt({ min: 1 }).withMessage('Valid category is required'),
  body('cost_price').isFloat({ min: 0 }).withMessage('Cost price must be non-negative'),
  body('selling_price').isFloat({ min: 0 }).withMessage('Selling price must be non-negative'),
  body('unit').optional().isLength({ max: 30 }),
  body('tax_rate').optional().isFloat({ min: 0, max: 100 }),
  body('status').optional().isIn(['active','inactive','discontinued']),
];

const categoryRules = [
  body('name').trim().notEmpty().withMessage('Category name is required').isLength({ min: 2, max: 100 }),
  body('status').optional().isIn(['active','inactive']),
];

module.exports = { validate, productRules, categoryRules };
