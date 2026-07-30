'use strict';
const router = require('express').Router();
const ctrl   = require('../controllers/stockTransaction.controller');
const { authenticate } = require('../../../../shared/middlewares/auth.middleware');
router.use(authenticate);
router.get('/', ctrl.getAll);
module.exports = router;
