'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const morgan    = require('morgan');
const rateLimit = require('express-rate-limit');
const { createProxyMiddleware } = require('http-proxy-middleware');
const crypto    = require('crypto');

const ApiResponse  = require('../../shared/utils/response');
const createLogger = require('../../shared/utils/logger');
const { authenticate } = require('../../shared/middlewares/auth.middleware');

const app    = express();
const logger = createLogger('API-GATEWAY');

const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
const developmentOrigins = process.env.NODE_ENV === 'production'
  ? []
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];
const allowedOrigins = [...new Set([...configuredOrigins, ...developmentOrigins])];
const allowAllOrigins = allowedOrigins.length === 0 || allowedOrigins.includes('*');
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowAllOrigins || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','X-Request-ID'],
  credentials: true,
  optionsSuccessStatus: 204,
};

// ── Security ──────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use('/api/', rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
  max:      parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please slow down.' },
}));

app.use(morgan('combined', { stream: { write: m => logger.info(m.trim()) } }));

// ── Request enrichment ────────────────────────────────────
app.use((req, res, next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader('X-Request-ID', req.requestId);
  res.setHeader('X-Powered-By', 'InventoryMS-Gateway');
  next();
});

// ── Health ────────────────────────────────────────────────
app.get('/health', (req, res) => {
  ApiResponse.success(res, {
    gateway: 'online',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    services: {
      auth:         process.env.AUTH_SERVICE_URL,
      product:      process.env.PRODUCT_SERVICE_URL,
      inventory:    process.env.INVENTORY_SERVICE_URL,
      order:        process.env.ORDER_SERVICE_URL,
      supplier:     process.env.SUPPLIER_SERVICE_URL,
      analytics:    process.env.ANALYTICS_SERVICE_URL,
      notification: process.env.NOTIFICATION_SERVICE_URL,
      file:         process.env.FILE_SERVICE_URL,
    },
  }, 'API Gateway running');
});

// ── Proxy factory ─────────────────────────────────────────
const proxy = (target) => createProxyMiddleware({
  target,
  changeOrigin: true,
  on: {
    error: (err, req, res) => {
      logger.error(`[PROXY ERROR] ${target}: ${err.message}`);
      if (!res.headersSent)
        res.status(503).json({ success: false, message: 'Service temporarily unavailable', service: target });
    },
    proxyReq: (pReq, req) => {
      if (req.user) {
        pReq.setHeader('X-User-ID',    String(req.user.id    || ''));
        pReq.setHeader('X-User-Role',  String(req.user.role  || ''));
        pReq.setHeader('X-User-Email', String(req.user.email || ''));
        pReq.setHeader('X-User-Name',  String(req.user.name  || ''));
      }
      pReq.setHeader('X-Request-ID', req.requestId || '');
      logger.debug(`→ ${req.method} ${req.path} → ${target}`);
    },
  },
});

// ── Service URL shortcuts ─────────────────────────────────
const AUTH  = process.env.AUTH_SERVICE_URL;
const PROD  = process.env.PRODUCT_SERVICE_URL;
const INV   = process.env.INVENTORY_SERVICE_URL;
const ORD   = process.env.ORDER_SERVICE_URL;
const SUP   = process.env.SUPPLIER_SERVICE_URL;
const ANA   = process.env.ANALYTICS_SERVICE_URL;
const NTF   = process.env.NOTIFICATION_SERVICE_URL;
const FIL   = process.env.FILE_SERVICE_URL;
const auth  = [authenticate];

// ── PUBLIC routes (no token required) ────────────────────
app.use('/api/auth',       proxy(AUTH));
app.use('/api/files/view', proxy(FIL));

// ── PROTECTED routes ──────────────────────────────────────
app.use('/api/users',             ...auth, proxy(AUTH));
app.use('/api/products',          ...auth, proxy(PROD));
app.use('/api/categories',        ...auth, proxy(PROD));
app.use('/api/inventory',         ...auth, proxy(INV));
app.use('/api/warehouses',        ...auth, proxy(INV));
app.use('/api/stock-transactions',...auth, proxy(INV));
app.use('/api/orders',            ...auth, proxy(ORD));
app.use('/api/purchase-orders',   ...auth, proxy(SUP));
app.use('/api/suppliers',         ...auth, proxy(SUP));
app.use('/api/analytics',         ...auth, proxy(ANA));
app.use('/api/notifications',     ...auth, proxy(NTF));
app.use('/api/files',             ...auth, proxy(FIL));

// ── 404 ───────────────────────────────────────────────────
app.use((req, res) => ApiResponse.notFound(res, `[${req.method}] ${req.originalUrl}`));

// ── Start ─────────────────────────────────────────────────
const PORT = process.env.API_GATEWAY_PORT || 3000;
app.listen(PORT, () => {
  logger.info(`🚀 API Gateway        → http://localhost:${PORT}`);
  logger.info(`🔐 Auth Service       → ${AUTH}`);
  logger.info(`📦 Product Service    → ${PROD}`);
  logger.info(`🏭 Inventory Service  → ${INV}`);
  logger.info(`🛒 Order Service      → ${ORD}`);
  logger.info(`🏪 Supplier Service   → ${SUP}`);
  logger.info(`📊 Analytics Service  → ${ANA}`);
  logger.info(`🔔 Notification Svc   → ${NTF}`);
  logger.info(`📁 File Service       → ${FIL}`);
});

module.exports = app;
