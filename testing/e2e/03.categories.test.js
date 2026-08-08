'use strict';
const { registerAndLogin } = require('../helpers/auth');
const { randomCategory } = require('../helpers/testData');

describe('Product categories - /api/categories', () => {
  test('staff can list categories', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.get('/api/categories');
    expect(res.status).toBe(200);
    // Unlike most list endpoints, /api/categories is not paginated: it returns
    // { categories: [...], total } directly under data (see category.controller#getAll).
    expect(Array.isArray(res.data.data.categories)).toBe(true);
  });

  test('staff cannot create a category', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.post('/api/categories', randomCategory());
    expect(res.status).toBe(403);
  });

  test('manager can create, fetch, update and admin can delete a category', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: admin } = await registerAndLogin('admin');

    const createRes = await manager.post('/api/categories', randomCategory());
    expect(createRes.status).toBe(201);
    const categoryId = createRes.data.data.category.id;

    const getRes = await manager.get(`/api/categories/${categoryId}`);
    expect(getRes.status).toBe(200);

    // KNOWN BUG: category.controller#update always rebuilds every column (name/slug/description/
    // parent_id/image/status) from req.body and does not merge with the existing row, so any field
    // omitted from the request body is bound as `undefined` and mysql2 throws a 500. Sending the full
    // record here works around that until the controller is fixed to do a partial/merge update.
    const updateRes = await manager.put(`/api/categories/${categoryId}`, {
      name: 'Updated Category Name', description: 'still an e2e test category', status: 'active',
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.data.data.category.name).toBe('Updated Category Name');

    const managerDelete = await manager.delete(`/api/categories/${categoryId}`);
    expect(managerDelete.status).toBe(403);

    const adminDelete = await admin.delete(`/api/categories/${categoryId}`);
    expect(adminDelete.status).toBe(200);
  });

  test('creating a category without a name fails validation', async () => {
    // KNOWN BUG: category.routes.js never wires up categoryRules/validate (they're exported from
    // category.validator.js but unused), so a missing `name` reaches the controller and crashes
    // slugify(undefined) instead of returning a clean 400. This test intentionally asserts the
    // CORRECT behavior and will stay red until the validation middleware is added to the route.
    const { client } = await registerAndLogin('manager');
    const res = await client.post('/api/categories', { description: 'no name here' });
    expect(res.status).toBe(400);
  });

  test('fetching a non-existent category returns 404', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.get('/api/categories/999999999');
    expect(res.status).toBe(404);
  });
});
