'use strict';
const { body, validationResult } = require('express-validator');
const ApiResponse = require('../../../../shared/utils/response');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return ApiResponse.badRequest(res, 'Validation failed', errors.array().map(e => ({ field: e.path, message: e.msg })));
  next();
};

const orderRules = [
  body('warehouse_id').isInt({ min: 1 }).withMessage('Valid warehouse is required'),
  body('order_type').optional().isIn(['sale','purchase','transfer']),
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.product_id').isInt({ min: 1 }),
  body('items.*.quantity').isInt({ min: 1 }),
  body('items.*.unit_price').isFloat({ min: 0 }),
];

module.exports = { validate, orderRules };
