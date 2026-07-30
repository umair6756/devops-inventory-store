'use strict';
const { body, validationResult } = require('express-validator');
const ApiResponse = require('../../../../shared/utils/response');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return ApiResponse.badRequest(res, 'Validation failed', errors.array().map(e => ({ field: e.path, message: e.msg })));
  next();
};

const supplierRules = [
  body('code').trim().notEmpty().withMessage('Supplier code is required'),
  body('company_name').trim().notEmpty().withMessage('Company name is required'),
  body('contact_person').trim().notEmpty().withMessage('Contact person is required'),
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('payment_terms').optional().isInt({ min: 0 }),
  body('credit_limit').optional().isFloat({ min: 0 }),
  body('rating').optional().isFloat({ min: 0, max: 5 }),
];

const purchaseOrderRules = [
  body('supplier_id').isInt({ min: 1 }).withMessage('Valid supplier is required'),
  body('warehouse_id').isInt({ min: 1 }).withMessage('Valid warehouse is required'),
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.product_id').isInt({ min: 1 }).withMessage('Valid product required'),
  body('items.*.quantity_ordered').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('items.*.unit_cost').isFloat({ min: 0 }).withMessage('Valid unit cost required'),
];

module.exports = { validate, supplierRules, purchaseOrderRules };
