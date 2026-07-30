'use strict';
const winston = require('winston');
const path    = require('path');
const fs      = require('fs');

const { combine, timestamp, printf, colorize, errors } = winston.format;
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const fmt = printf(({ level, message, timestamp, service, stack, ...meta }) => {
  let line = `${timestamp} [${service || 'APP'}] ${level.toUpperCase()}: ${message}`;
  if (Object.keys(meta).length) line += ` ${JSON.stringify(meta)}`;
  if (stack) line += `\n${stack}`;
  return line;
});

const createLogger = (serviceName) => winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  defaultMeta: { service: serviceName },
  format: combine(errors({ stack: true }), timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), fmt),
  transports: [
    new winston.transports.Console({
      format: combine(colorize({ all: true }), errors({ stack: true }),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), fmt),
    }),
    new winston.transports.File({ filename: path.join(logsDir, 'combined.log'), maxsize: 10485760, maxFiles: 5 }),
    new winston.transports.File({ filename: path.join(logsDir, 'error.log'), level: 'error', maxsize: 10485760, maxFiles: 5 }),
  ],
});

module.exports = createLogger;
