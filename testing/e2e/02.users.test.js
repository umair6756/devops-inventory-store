'use strict';
const { registerAndLogin } = require('../helpers/auth');
const { randomUser } = require('../helpers/testData');

describe('User management - /api/users (admin/manager only)', () => {
  test('staff cannot list users', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.get('/api/users');
    expect(res.status).toBe(403);
  });

  test('manager can list users', async () => {
    const { client } = await registerAndLogin('manager');
    const res = await client.get('/api/users');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.data.data)).toBe(true);
  });

  test('manager cannot create a user (admin only)', async () => {
    const { client } = await registerAndLogin('manager');
    const res = await client.post('/api/users', randomUser('staff'));
    expect(res.status).toBe(403);
  });

  test('admin can create, fetch, update, reset password and delete a user', async () => {
    const { client: admin } = await registerAndLogin('admin');
    const newUser = randomUser('viewer');

    const createRes = await admin.post('/api/users', newUser);
    expect(createRes.status).toBe(201);
    const userId = createRes.data.data.user.id;

    const getRes = await admin.get(`/api/users/${userId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.data.data.user.email).toBe(newUser.email);

    const updateRes = await admin.put(`/api/users/${userId}`, { name: 'Renamed User' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.data.data.user.name).toBe('Renamed User');

    const resetRes = await admin.post(`/api/users/${userId}/reset-password`, { newPassword: 'ResetPass123' });
    expect(resetRes.status).toBe(200);

    const { anon } = require('../helpers/auth');
    const loginWithNewPass = await anon.post('/api/auth/login', { email: newUser.email, password: 'ResetPass123' });
    expect(loginWithNewPass.status).toBe(200);

    const deleteRes = await admin.delete(`/api/users/${userId}`);
    expect(deleteRes.status).toBe(200);

    const getAfterDelete = await admin.get(`/api/users/${userId}`);
    expect(getAfterDelete.status).toBe(404);
  });

  test('admin cannot delete their own account', async () => {
    const { client, user } = await registerAndLogin('admin');
    const res = await client.delete(`/api/users/${user.id}`);
    expect(res.status).toBe(400);
  });

  test('unauthenticated request is rejected', async () => {
    const { anon } = require('../helpers/auth');
    const res = await anon.get('/api/users');
    expect(res.status).toBe(401);
  });
});
