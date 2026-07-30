'use strict';
const router = require('express').Router();
const ctrl   = require('../controllers/file.controller');
const { uploadImage, uploadDoc } = require('../utils/multer');
const { authenticate, managerOrAdmin } = require('../../../../shared/middlewares/auth.middleware');

// Public – serve files
router.get('/view/:folder/:filename', ctrl.serveFile);

// Protected
router.use(authenticate);
router.post('/upload/image/:folder',    uploadImage.single('image'),        ctrl.uploadImage);
router.post('/upload/images/:folder',   uploadImage.array('images', 10),    ctrl.uploadMultiple);
router.post('/upload/document/:folder', uploadDoc.single('document'),       ctrl.uploadDocument);
router.get ('/list/:folder',            managerOrAdmin,                      ctrl.listFiles);
router.delete('/:folder/:filename',     managerOrAdmin,                      ctrl.deleteFile);
module.exports = router;
