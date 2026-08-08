'use strict';
const { anon } = require('../helpers/auth');

describe('Gateway health & CORS', () => {
  test('GET /health returns gateway + service map', async () => {
    const res = await anon.get('/health');
    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(res.data.data.gateway).toBe('online');
    expect(res.data.data.services).toHaveProperty('auth');
  });

  test('unknown route returns 404 via gateway not-found handler', async () => {
    const res = await anon.get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.data.success).toBe(false);
  });

  test('CORS preflight for an allowed origin succeeds without redirect', async () => {
    const res = await anon.options('/api/auth/login', {
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type',
      },
      maxRedirects: 0,
    });
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  test('CORS rejects a disallowed origin', async () => {
    const res = await anon.get('/health', {
      headers: { Origin: 'http://evil.example.com' },
    });
    // gateway CORS middleware errors out for disallowed origins
    expect([403, 500]).toContain(res.status);
  });
});
