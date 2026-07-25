'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../../../.env') });
const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const morgan   = require('morgan');
const db       = require('../../../shared/database/connection');
const { errorHandler, notFoundHandler } = require('../../../shared/middlewares/error.middleware');
const createLogger = require('../../../shared/utils/logger');

const app    = express();
const logger = createLogger('AUTH-SERVICE');

app.use(helmet()); app.use(cors()); app.use(express.json()); app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev', { stream: { write: m => logger.debug(m.trim()) } }));

app.get('/health', (req, res) => res.json({ success: true, service: 'auth', status: 'online' }));
app.use('/api/auth',  require('./routes/auth.routes'));
app.use('/api/users', require('./routes/users.routes'));
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.AUTH_SERVICE_PORT || 3001;
(async () => {
  await db.connect();
  app.listen(PORT, () => logger.info(`🔐 Auth Service → port ${PORT}`));
})();
module.exports = app;
