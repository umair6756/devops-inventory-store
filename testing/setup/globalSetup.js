'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../.env.test') });
const http = require('http');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3010';
const MAX_WAIT_MS = 60000;
const POLL_INTERVAL_MS = 2000;

function pingHealth() {
  return new Promise((resolve) => {
    const req = http.get(`${BASE_URL}/health`, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(3000, () => { req.destroy(); resolve(false); });
  });
}

module.exports = async () => {
  const deadline = Date.now() + MAX_WAIT_MS;
  process.stdout.write(`\n[globalSetup] Waiting for API Gateway at ${BASE_URL}/health ...\n`);
  while (Date.now() < deadline) {
    if (await pingHealth()) {
      process.stdout.write('[globalSetup] Gateway is up. Starting test suite.\n');
      return;
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
  throw new Error(
    `API Gateway did not become healthy at ${BASE_URL}/health within ${MAX_WAIT_MS}ms. ` +
    'Make sure the backend stack is running (docker compose up -d) before running tests.'
  );
};
