'use strict';
const router = require('express').Router();
const ctrl   = require('../controllers/auth.controller');
const { authenticate } = require('../../../../shared/middlewares/auth.middleware');
const { registerRules, loginRules, changePasswordRules, validate } = require('../validators/auth.validator');

router.post('/register',           registerRules,       validate, ctrl.register);
router.post('/login',              loginRules,          validate, ctrl.login);
router.post('/refresh',                                           ctrl.refreshToken);
router.post('/logout',                                            ctrl.logout);
router.get ('/me',                 authenticate,                  ctrl.getMe);
router.put ('/me',                 authenticate,                  ctrl.updateMe);
router.post('/me/change-password', authenticate, changePasswordRules, validate, ctrl.changePassword);
module.exports = router;
