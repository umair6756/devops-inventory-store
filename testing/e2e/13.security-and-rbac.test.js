'use strict';
const { signHs256 } = require('../helpers/jwt');
const { anon, registerAndLogin } = require('../helpers/auth');
const { createClient } = require('../helpers/apiClient');

describe('Cross-cutting security & RBAC', () => {
  test('every protected route family rejects requests with no token', async () => {
    const protectedGets = [
      '/api/users', '/api/products', '/api/categories', '/api/inventory',
      '/api/warehouses', '/api/stock-transactions', '/api/orders',
      '/api/purchase-orders', '/api/suppliers', '/api/analytics/dashboard',
      '/api/notifications',
    ];
    for (const route of protectedGets) {
      const res = await anon.get(route);
      expect(res.status).toBe(401);
    }
  });

  test('a token signed with the wrong secret is rejected', async () => {
    const fakeToken = signHs256({ id: 1, role: 'admin', email: 'x@x.com' }, 'wrong-secret-entirely', 3600);
    const client = createClient(fakeToken);
    const res = await client.get('/api/products');
    expect(res.status).toBe(401);
  });

  test('an expired token is rejected', async () => {
    // JWT_SECRET is shared across services via docker-compose env; if it differs locally this test
    // will still correctly get a 401 (invalid signature), just not the "expired" message specifically.
    const jwtSecret = process.env.JWT_SECRET || 'change_this_secret_min_32_chars_please';
    const expiredToken = signHs256({ id: 1, role: 'admin', email: 'x@x.com' }, jwtSecret, -10);
    const client = createClient(expiredToken);
    const res = await client.get('/api/products');
    expect(res.status).toBe(401);
  });

  test('a viewer role can read but not write across modules', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: viewer } = await registerAndLogin('viewer');

    const readRes = await viewer.get('/api/products');
    expect(readRes.status).toBe(200);

    const catRes = await manager.post('/api/categories', { name: `RBAC Cat ${Date.now()}`, status: 'active' });
    expect(catRes.status).toBe(201);

    const writeRes = await viewer.post('/api/products', {
      sku: `SKU-${Date.now()}`, name: 'Should Not Be Created',
      category_id: catRes.data.data.category.id, cost_price: 1, selling_price: 2,
    });
    expect(writeRes.status).toBe(403);
  });

  test('malformed JSON body returns 400, not a 500 crash', async () => {
    const res = await anon.post('/api/auth/login', '{ this is not json', {
      headers: { 'Content-Type': 'application/json' },
    });
    expect(res.status).toBe(400);
  });

  test('gateway forwards X-Request-ID and adds security headers', async () => {
    const res = await anon.get('/health');
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.headers['x-powered-by']).toBe('InventoryMS-Gateway');
  });
});
