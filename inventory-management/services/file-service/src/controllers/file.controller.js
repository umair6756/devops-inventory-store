'use strict';
const path   = require('path');
const fs     = require('fs');
const sharp  = require('sharp');
const ApiResponse = require('../../../../shared/utils/response');
const createLogger = require('../../../../shared/utils/logger');
const logger = createLogger('FILE-SERVICE');

const UPLOAD_BASE = path.join(__dirname, '../../uploads');

exports.uploadImage = async (req, res, next) => {
  try {
    if (!req.file) return ApiResponse.badRequest(res, 'No image file provided');
    const folder   = req.params.folder || 'temp';
    const filePath = req.file.path;
    const ext      = path.extname(req.file.filename);
    const baseName = path.basename(req.file.filename, ext);
    const thumbName = `${baseName}-thumb${ext}`;
    const thumbPath = path.join(path.dirname(filePath), thumbName);

    // Generate thumbnail with sharp
    await sharp(filePath)
      .resize(300, 300, { fit: 'cover', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toFile(thumbPath);

    // Optimize original
    const optimizedPath = filePath + '.opt' + ext;
    await sharp(filePath)
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toFile(optimizedPath);
    fs.unlinkSync(filePath);
    fs.renameSync(optimizedPath, filePath);

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const fileUrl  = `${baseUrl}/api/files/view/${folder}/${req.file.filename}`;
    const thumbUrl = `${baseUrl}/api/files/view/${folder}/${thumbName}`;

    logger.info(`Image uploaded: ${req.file.filename}`);
    return ApiResponse.created(res, {
      filename:      req.file.filename,
      original_name: req.file.originalname,
      size:          req.file.size,
      mimetype:      req.file.mimetype,
      url:           fileUrl,
      thumbnail_url: thumbUrl,
      folder,
    }, 'Image uploaded successfully');
  } catch (e) { next(e); }
};

exports.uploadMultiple = async (req, res, next) => {
  try {
    if (!req.files || !req.files.length) return ApiResponse.badRequest(res, 'No files provided');
    const folder  = req.params.folder || 'temp';
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const uploaded = [];

    for (const file of req.files) {
      const ext      = path.extname(file.filename);
      const baseName = path.basename(file.filename, ext);
      const thumbName = `${baseName}-thumb${ext}`;
      const thumbPath = path.join(path.dirname(file.path), thumbName);
      await sharp(file.path).resize(300, 300, { fit: 'cover', withoutEnlargement: true }).jpeg({ quality: 80 }).toFile(thumbPath);
      uploaded.push({
        filename:      file.filename,
        original_name: file.originalname,
        size:          file.size,
        url:           `${baseUrl}/api/files/view/${folder}/${file.filename}`,
        thumbnail_url: `${baseUrl}/api/files/view/${folder}/${thumbName}`,
      });
    }
    return ApiResponse.created(res, { files: uploaded, count: uploaded.length });
  } catch (e) { next(e); }
};

exports.uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) return ApiResponse.badRequest(res, 'No document file provided');
    const folder  = req.params.folder || 'documents';
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return ApiResponse.created(res, {
      filename:      req.file.filename,
      original_name: req.file.originalname,
      size:          req.file.size,
      mimetype:      req.file.mimetype,
      url:           `${baseUrl}/api/files/view/${folder}/${req.file.filename}`,
      folder,
    }, 'Document uploaded successfully');
  } catch (e) { next(e); }
};

exports.serveFile = (req, res, next) => {
  try {
    const { folder, filename } = req.params;
    // Prevent path traversal
    if (folder.includes('..') || filename.includes('..'))
      return ApiResponse.forbidden(res, 'Invalid path');
    const filePath = path.join(UPLOAD_BASE, folder, filename);
    if (!fs.existsSync(filePath)) return ApiResponse.notFound(res, 'File');
    res.sendFile(filePath);
  } catch (e) { next(e); }
};

exports.deleteFile = async (req, res, next) => {
  try {
    const { folder, filename } = req.params;
    if (folder.includes('..') || filename.includes('..'))
      return ApiResponse.forbidden(res, 'Invalid path');
    const filePath = path.join(UPLOAD_BASE, folder, filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    // Also delete thumbnail if exists
    const ext       = path.extname(filename);
    const baseName  = path.basename(filename, ext);
    const thumbPath = path.join(UPLOAD_BASE, folder, `${baseName}-thumb${ext}`);
    if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
    logger.info(`File deleted: ${folder}/${filename}`);
    return ApiResponse.success(res, null, 'File deleted');
  } catch (e) { next(e); }
};

exports.listFiles = (req, res, next) => {
  try {
    const folder = req.params.folder;
    if (folder.includes('..')) return ApiResponse.forbidden(res, 'Invalid path');
    const dir = path.join(UPLOAD_BASE, folder);
    if (!fs.existsSync(dir)) return ApiResponse.success(res, { files: [] });
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const files = fs.readdirSync(dir)
      .filter(f => !f.includes('-thumb'))
      .map(f => {
        const stat = fs.statSync(path.join(dir, f));
        return { filename: f, size: stat.size, url: `${baseUrl}/api/files/view/${folder}/${f}`, modified: stat.mtime };
      });
    return ApiResponse.success(res, { files, count: files.length });
  } catch (e) { next(e); }
};
