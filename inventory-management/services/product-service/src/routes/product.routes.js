'use strict';
const router = require('express').Router();
const ctrl   = require('../controllers/product.controller');
const { authenticate, adminOnly, managerOrAdmin } = require('../../../../shared/middlewares/auth.middleware');
const { validate, productRules } = require('../validators/product.validator');

router.use(authenticate);
router.get   ('/low-stock', ctrl.getLowStock);
router.get   ('/',          ctrl.getAll);
router.post  ('/',          managerOrAdmin, productRules, validate, ctrl.create);
router.get   ('/:id',       ctrl.getById);
router.put   ('/:id',       managerOrAdmin, ctrl.update);
router.delete('/:id',       adminOnly,      ctrl.delete);
router.post  ('/:id/images',        managerOrAdmin, ctrl.addImage);
router.delete('/:id/images/:imageId', managerOrAdmin, ctrl.deleteImage);
module.exports = router;
