'use strict';
const axios = require('axios');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3010';

/**
 * Creates an axios instance that never throws on non-2xx status codes,
 * so every test asserts on `res.status` / `res.data` explicitly instead
 * of relying on try/catch around HTTP errors.
 */
function createClient(token) {
  return axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
    validateStatus: () => true,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

module.exports = { createClient, BASE_URL };
