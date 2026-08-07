'use strict';
const { registerAndLogin } = require('../helpers/auth');
const { randomWarehouse } = require('../helpers/testData');

describe('Warehouses - /api/warehouses', () => {
  test('staff can list warehouses but cannot create one', async () => {
    const { client } = await registerAndLogin('staff');
    const listRes = await client.get('/api/warehouses');
    expect(listRes.status).toBe(200);

    const createRes = await client.post('/api/warehouses', randomWarehouse());
    expect(createRes.status).toBe(403);
  });

  test('manager can create and update a warehouse; only admin can delete it', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: admin } = await registerAndLogin('admin');

    const original = randomWarehouse();
    const createRes = await manager.post('/api/warehouses', original);
    expect(createRes.status).toBe(201);
    const warehouseId = createRes.data.data.warehouse.id;

    const getRes = await manager.get(`/api/warehouses/${warehouseId}`);
    expect(getRes.status).toBe(200);

    // KNOWN BUG: warehouse.model#update rebuilds every column (code/name/address/city/country/
    // manager_id/phone/status) from the request body with no merge against the existing row, so a
    // partial PUT (e.g. just { city }) binds `undefined` for the omitted columns and mysql2 throws
    // a 500. Sending the full record works around it until the model does a partial/merge update.
    const updateRes = await manager.put(`/api/warehouses/${warehouseId}`, {
      ...original, city: 'Lahore', status: 'active',
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.data.data.warehouse.city).toBe('Lahore');

    const managerDelete = await manager.delete(`/api/warehouses/${warehouseId}`);
    expect(managerDelete.status).toBe(403);

    const adminDelete = await admin.delete(`/api/warehouses/${warehouseId}`);
    expect(adminDelete.status).toBe(200);
  });

  test('creating a warehouse with a duplicate code fails', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const payload = randomWarehouse();
    const first = await manager.post('/api/warehouses', payload);
    expect(first.status).toBe(201);
    const second = await manager.post('/api/warehouses', payload);
    expect(second.status).toBe(409);
  });
});
