'use strict';
const { registerAndLogin } = require('../helpers/auth');
const { randomCategory, randomProduct } = require('../helpers/testData');

describe('Products - /api/products', () => {
  async function createCategory(client) {
    const res = await client.post('/api/categories', randomCategory());
    expect(res.status).toBe(201);
    return res.data.data.category.id;
  }

  test('manager can create a product, staff can read it', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');
    const categoryId = await createCategory(manager);

    const createRes = await manager.post('/api/products', randomProduct(categoryId));
    expect(createRes.status).toBe(201);
    const productId = createRes.data.data.product.id;

    const listRes = await staff.get('/api/products');
    expect(listRes.status).toBe(200);

    const getRes = await staff.get(`/api/products/${productId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.data.data.product.id).toBe(productId);
  });

  test('staff cannot create a product', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');
    const categoryId = await createCategory(manager);

    const res = await staff.post('/api/products', randomProduct(categoryId));
    expect(res.status).toBe(403);
  });

  test('creating a product with a duplicate SKU fails', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const categoryId = await createCategory(manager);
    const payload = randomProduct(categoryId);

    const first = await manager.post('/api/products', payload);
    expect(first.status).toBe(201);
    const second = await manager.post('/api/products', payload);
    expect([400, 409]).toContain(second.status);
  });

  test('creating a product with invalid prices fails validation', async () => {
    // KNOWN BUG: product.routes.js never wires up productRules/validate from product.validator.js
    // (they're exported but unused), so an out-of-range cost_price reaches MySQL raw and the
    // UNSIGNED column constraint throws "Out of range value", which the generic error handler
    // turns into a 500 instead of a clean 400. This test asserts the CORRECT behavior and will
    // stay red until the validation middleware is added to the route.
    const { client: manager } = await registerAndLogin('manager');
    const categoryId = await createCategory(manager);
    const res = await manager.post('/api/products', randomProduct(categoryId, { cost_price: -5 }));
    expect(res.status).toBe(400);
  });

  test('manager can update a product, admin can delete it', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: admin } = await registerAndLogin('admin');
    const categoryId = await createCategory(manager);
    const createRes = await manager.post('/api/products', randomProduct(categoryId));
    const productId = createRes.data.data.product.id;

    const updateRes = await manager.put(`/api/products/${productId}`, { name: 'Renamed Product' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.data.data.product.name).toBe('Renamed Product');

    const managerDelete = await manager.delete(`/api/products/${productId}`);
    expect(managerDelete.status).toBe(403);

    const adminDelete = await admin.delete(`/api/products/${productId}`);
    expect(adminDelete.status).toBe(200);
  });

  test('GET /api/products/low-stock is reachable for authenticated users', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.get('/api/products/low-stock');
    expect(res.status).toBe(200);
  });
});
