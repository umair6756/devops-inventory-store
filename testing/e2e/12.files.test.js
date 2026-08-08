'use strict';
const http = require('http');
const { URL } = require('url');
const FormData = require('form-data');
const { registerAndLogin, anon } = require('../helpers/auth');
const { BASE_URL } = require('../helpers/apiClient');

/**
 * Sends a raw GET with the exact literal path given, bypassing any client-side URL
 * normalization. This matters for the path-traversal test below: axios (like curl and
 * Node's `http.get(urlString)`) normalizes `..` segments - even percent-encoded ones
 * (`%2e%2e`) - before the request ever leaves the machine, so the "attack" string never
 * actually reaches the server. Using `http.request` with a pre-built `path` string is the
 * only way to prove what the server does when it *does* receive raw traversal bytes.
 */
function rawGet(literalPath) {
  const target = new URL(BASE_URL);
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: target.hostname, port: target.port, path: literalPath, method: 'GET' },
      (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve({ status: res.statusCode, body }));
      }
    );
    req.on('error', reject);
    req.end();
  });
}

// Smallest possible valid 1x1 transparent PNG, as a Buffer.
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('File uploads - /api/files', () => {
  test('manager can upload an image, list it, view it publicly and delete it', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const folder = `e2e-${Date.now()}`;

    const form = new FormData();
    form.append('image', Buffer.from(TINY_PNG_BASE64, 'base64'), { filename: 'tiny.png', contentType: 'image/png' });

    const uploadRes = await manager.post(`/api/files/upload/image/${folder}`, form, {
      headers: form.getHeaders(),
    });
    expect(uploadRes.status).toBe(201);
    const { filename } = uploadRes.data.data;
    expect(filename).toMatch(/\.png$/);

    const listRes = await manager.get(`/api/files/list/${folder}`);
    expect(listRes.status).toBe(200);
    expect(listRes.data.data.files.some((f) => f.filename === filename)).toBe(true);

    // Public route, no auth required, mounted before the JWT gate on both gateway and service.
    const viewRes = await anon.get(`/api/files/view/${folder}/${filename}`);
    expect(viewRes.status).toBe(200);

    const deleteRes = await manager.delete(`/api/files/${folder}/${filename}`);
    expect(deleteRes.status).toBe(200);

    const viewAfterDelete = await anon.get(`/api/files/view/${folder}/${filename}`);
    expect(viewAfterDelete.status).toBe(404);
  });

  test('staff cannot list or delete files (manager/admin only)', async () => {
    const { client: staff } = await registerAndLogin('staff');
    const listRes = await staff.get('/api/files/list/some-folder');
    expect(listRes.status).toBe(403);

    const deleteRes = await staff.delete('/api/files/some-folder/some-file.png');
    expect(deleteRes.status).toBe(403);
  });

  test('uploading without a file is rejected', async () => {
    const { client: manager } = await registerAndLogin('manager');
    // A well-formed multipart body with no "image" part (as opposed to a fully empty body,
    // which busboy/multer treats as a malformed stream and errors on before the controller
    // even runs) - this is what a real "no file selected" browser submission looks like.
    const form = new FormData();
    form.append('note', 'no file attached');
    const res = await manager.post(`/api/files/upload/image/e2e-empty`, form, { headers: form.getHeaders() });
    expect(res.status).toBe(400);
  });

  test('path traversal in the public view route is blocked', async () => {
    const res = await rawGet('/api/files/view/%2e%2e/package.json');
    expect(res.status).toBe(403);
    expect(JSON.parse(res.body).success).toBe(false);
  });

  test('uploading a document requires authentication', async () => {
    const form = new FormData();
    form.append('document', Buffer.from(TINY_PNG_BASE64, 'base64'), { filename: 'tiny.png', contentType: 'image/png' });
    const res = await anon.post('/api/files/upload/document/e2e-docs', form, { headers: form.getHeaders() });
    expect(res.status).toBe(401);
  });
});
