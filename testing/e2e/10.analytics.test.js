'use strict';
const { registerAndLogin } = require('../helpers/auth');

describe('Analytics - /api/analytics', () => {
  test('any authenticated role can view the dashboard', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.get('/api/analytics/dashboard');
    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
  });

  test('unauthenticated requests are rejected', async () => {
    const { anon } = require('../helpers/auth');
    const res = await anon.get('/api/analytics/dashboard');
    expect(res.status).toBe(401);
  });

  test('staff cannot access manager/admin-only reports', async () => {
    const { client } = await registerAndLogin('staff');
    const endpoints = ['/api/analytics/sales', '/api/analytics/inventory', '/api/analytics/suppliers', '/api/analytics/activity'];
    for (const endpoint of endpoints) {
      const res = await client.get(endpoint);
      expect(res.status).toBe(403);
    }
  });

  test('manager can access sales, inventory, supplier and activity reports', async () => {
    const { client } = await registerAndLogin('manager');
    const endpoints = ['/api/analytics/sales', '/api/analytics/inventory', '/api/analytics/suppliers', '/api/analytics/activity'];
    for (const endpoint of endpoints) {
      const res = await client.get(endpoint);
      expect(res.status).toBe(200);
    }
  });
});
