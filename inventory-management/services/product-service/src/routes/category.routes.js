'use strict';
const router = require('express').Router();
const ctrl   = require('../controllers/category.controller');
const { authenticate, adminOnly, managerOrAdmin } = require('../../../../shared/middlewares/auth.middleware');

router.use(authenticate);
router.get   ('/',    ctrl.getAll);
router.post  ('/',    managerOrAdmin, ctrl.create);
router.get   ('/:id', ctrl.getById);
router.put   ('/:id', managerOrAdmin, ctrl.update);
router.delete('/:id', adminOnly,      ctrl.delete);
module.exports = router;
