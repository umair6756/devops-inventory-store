'use strict';
const { anon, registerAndLogin } = require('../helpers/auth');
const { randomUser } = require('../helpers/testData');

describe('Auth service - /api/auth', () => {
  test('register a new user succeeds', async () => {
    const payload = randomUser('staff');
    const res = await anon.post('/api/auth/register', payload);
    expect(res.status).toBe(201);
    expect(res.data.success).toBe(true);
    expect(res.data.data.user.email).toBe(payload.email);
    expect(res.data.data.user.password).toBeUndefined();
  });

  test('register rejects duplicate email', async () => {
    const payload = randomUser('staff');
    const first = await anon.post('/api/auth/register', payload);
    expect(first.status).toBe(201);
    const second = await anon.post('/api/auth/register', payload);
    expect(second.status).toBe(409);
  });

  test('register rejects a weak password', async () => {
    const payload = randomUser('staff', { password: 'weak' });
    const res = await anon.post('/api/auth/register', payload);
    expect(res.status).toBe(400);
    expect(res.data.success).toBe(false);
  });

  test('register rejects an invalid role', async () => {
    const payload = randomUser('staff', { role: 'superuser' });
    const res = await anon.post('/api/auth/register', payload);
    expect(res.status).toBe(400);
  });

  test('login succeeds with correct credentials and returns tokens', async () => {
    const payload = randomUser('staff');
    await anon.post('/api/auth/register', payload);
    const res = await anon.post('/api/auth/login', { email: payload.email, password: payload.password });
    expect(res.status).toBe(200);
    expect(typeof res.data.data.accessToken).toBe('string');
    expect(typeof res.data.data.refreshToken).toBe('string');
  });

  test('login fails with wrong password', async () => {
    const payload = randomUser('staff');
    await anon.post('/api/auth/register', payload);
    const res = await anon.post('/api/auth/login', { email: payload.email, password: 'WrongPass123' });
    expect(res.status).toBe(401);
  });

  test('login fails for unknown email', async () => {
    const res = await anon.post('/api/auth/login', { email: 'nobody@example.com', password: 'Passw0rd123' });
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me requires a token', async () => {
    const res = await anon.get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me returns the authenticated user profile', async () => {
    const { client, user } = await registerAndLogin('staff');
    const res = await client.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.data.data.user.email).toBe(user.email);
  });

  test('PUT /api/auth/me updates the profile', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.put('/api/auth/me', { name: 'Updated Name', phone: '03111234567' });
    expect(res.status).toBe(200);
    expect(res.data.data.user.name).toBe('Updated Name');
  });

  test('change password with wrong current password fails', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.post('/api/auth/me/change-password', {
      currentPassword: 'WrongCurrent1',
      newPassword: 'NewPassw0rd1',
    });
    expect(res.status).toBe(400);
  });

  test('change password succeeds and old password stops working', async () => {
    const { client, credentials } = await registerAndLogin('staff');
    const res = await client.post('/api/auth/me/change-password', {
      currentPassword: credentials.password,
      newPassword: 'NewPassw0rd1',
    });
    expect(res.status).toBe(200);

    const oldLogin = await anon.post('/api/auth/login', {
      email: credentials.email,
      password: credentials.password,
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await anon.post('/api/auth/login', {
      email: credentials.email,
      password: 'NewPassw0rd1',
    });
    expect(newLogin.status).toBe(200);
  });

  test('refresh token issues a new access token', async () => {
    const payload = randomUser('staff');
    await anon.post('/api/auth/register', payload);
    const login = await anon.post('/api/auth/login', { email: payload.email, password: payload.password });
    const res = await anon.post('/api/auth/refresh', { refreshToken: login.data.data.refreshToken });
    expect(res.status).toBe(200);
    expect(typeof res.data.data.accessToken).toBe('string');
  });

  test('refresh fails with an invalid refresh token', async () => {
    const res = await anon.post('/api/auth/refresh', { refreshToken: 'not-a-real-token' });
    expect(res.status).toBe(401);
  });

  test('logout succeeds', async () => {
    const payload = randomUser('staff');
    await anon.post('/api/auth/register', payload);
    const login = await anon.post('/api/auth/login', { email: payload.email, password: payload.password });
    const res = await anon.post('/api/auth/logout', { refreshToken: login.data.data.refreshToken });
    expect(res.status).toBe(200);
  });

  test('protected route rejects a malformed bearer token', async () => {
    const { createClient } = require('../helpers/apiClient');
    const client = createClient('this.is.not.a.jwt');
    const res = await client.get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
