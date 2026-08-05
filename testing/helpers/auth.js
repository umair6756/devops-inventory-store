'use strict';
const { createClient } = require('./apiClient');
const { randomUser } = require('./testData');

const anon = createClient();

/**
 * Registers a brand-new user with the given role and logs them in.
 * Returns { user, token, client } where `client` is an axios instance
 * pre-authenticated as that user.
 */
async function registerAndLogin(role = 'staff', overrides = {}) {
  const payload = randomUser(role, overrides);

  const registerRes = await anon.post('/api/auth/register', payload);
  if (registerRes.status !== 201) {
    throw new Error(
      `Failed to register test user (role=${role}): ${registerRes.status} ${JSON.stringify(registerRes.data)}`
    );
  }

  const loginRes = await anon.post('/api/auth/login', {
    email: payload.email,
    password: payload.password,
  });
  if (loginRes.status !== 200) {
    throw new Error(
      `Failed to login test user (role=${role}): ${loginRes.status} ${JSON.stringify(loginRes.data)}`
    );
  }

  const token = loginRes.data.data.accessToken || loginRes.data.data.token;
  const user = loginRes.data.data.user || registerRes.data.data.user;

  return { user, token, credentials: payload, client: createClient(token) };
}

module.exports = { anon, registerAndLogin };
