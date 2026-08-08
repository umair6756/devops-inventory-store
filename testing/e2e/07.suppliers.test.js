'use strict';
const { registerAndLogin } = require('../helpers/auth');
const { randomSupplier } = require('../helpers/testData');

describe('Suppliers - /api/suppliers', () => {
  test('staff can list suppliers but cannot create one', async () => {
    const { client } = await registerAndLogin('staff');
    const listRes = await client.get('/api/suppliers');
    expect(listRes.status).toBe(200);

    const createRes = await client.post('/api/suppliers', randomSupplier());
    expect(createRes.status).toBe(403);
  });

  test('manager can create, fetch (with purchase history) and update a supplier; only admin deletes', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: admin } = await registerAndLogin('admin');

    const createRes = await manager.post('/api/suppliers', randomSupplier());
    expect(createRes.status).toBe(201);
    const supplierId = createRes.data.data.supplier.id;

    const getRes = await manager.get(`/api/suppliers/${supplierId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.data.data.supplier).toHaveProperty('purchase_history');

    const updateRes = await manager.put(`/api/suppliers/${supplierId}`, { rating: 5 });
    expect(updateRes.status).toBe(200);

    const managerDelete = await manager.delete(`/api/suppliers/${supplierId}`);
    expect(managerDelete.status).toBe(403);

    const adminDelete = await admin.delete(`/api/suppliers/${supplierId}`);
    expect(adminDelete.status).toBe(200);
  });

  test('duplicate supplier code is rejected', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const payload = randomSupplier();
    const first = await manager.post('/api/suppliers', payload);
    expect(first.status).toBe(201);
    const second = await manager.post('/api/suppliers', { ...payload, email: `other.${Date.now()}@example.com` });
    expect(second.status).toBe(409);
  });

  test('duplicate supplier email is rejected', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const payload = randomSupplier();
    const first = await manager.post('/api/suppliers', payload);
    expect(first.status).toBe(201);
    const second = await manager.post('/api/suppliers', { ...payload, code: `OTHER-${Date.now()}` });
    expect(second.status).toBe(409);
  });

  test('creating a supplier missing required fields fails validation', async () => {
    // KNOWN BUG: supplier.routes.js never wires up supplierRules/validate from
    // supplier.validator.js (exported but unused), so a missing required field (code,
    // contact_person, email, phone) reaches SupplierModel.create with `undefined` values and
    // mysql2 throws a 500 instead of a clean 400. This test asserts the CORRECT behavior and
    // will stay red until the validation middleware is added to the route.
    const { client: manager } = await registerAndLogin('manager');
    const res = await manager.post('/api/suppliers', { company_name: 'Missing Fields Inc' });
    expect(res.status).toBe(400);
  });
});
