'use strict';
const router = require('express').Router();
const ctrl   = require('../controllers/users.controller');
const { authenticate, adminOnly, managerOrAdmin } = require('../../../../shared/middlewares/auth.middleware');

router.use(authenticate);
router.get   ('/',          managerOrAdmin, ctrl.getAll);
router.post  ('/',          adminOnly,      ctrl.create);
router.get   ('/:id',       managerOrAdmin, ctrl.getById);
router.put   ('/:id',       adminOnly,      ctrl.update);
router.delete('/:id',       adminOnly,      ctrl.delete);
router.post  ('/:id/reset-password', adminOnly, ctrl.resetPassword);
module.exports = router;
