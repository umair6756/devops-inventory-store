'use strict';
const { registerAndLogin } = require('../helpers/auth');

describe('Notifications - /api/notifications', () => {
  test('manager can create a notification; staff can list, count, mark read/all-read and delete', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');

    const createRes = await manager.post('/api/notifications', {
      type: 'info',
      category: 'general',
      title: 'Test Notification',
      message: 'This is an e2e test notification',
    });
    expect(createRes.status).toBe(201);
    const notifId = createRes.data.data.notification.id;

    const listRes = await staff.get('/api/notifications');
    expect(listRes.status).toBe(200);

    const unreadRes = await staff.get('/api/notifications/unread-count');
    expect(unreadRes.status).toBe(200);
    expect(typeof unreadRes.data.data.count).toBe('number');

    const markReadRes = await staff.patch(`/api/notifications/${notifId}/read`);
    expect(markReadRes.status).toBe(200);

    const markAllRes = await staff.post('/api/notifications/mark-all-read');
    expect(markAllRes.status).toBe(200);

    const deleteRes = await staff.delete(`/api/notifications/${notifId}`);
    expect(deleteRes.status).toBe(200);
  });

  test('staff cannot create a notification (manager/admin only)', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.post('/api/notifications', {
      type: 'info', category: 'general', title: 'x', message: 'y',
    });
    expect(res.status).toBe(403);
  });

  test('manager can send a low-stock alert; staff and unauthenticated users cannot', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');
    const { anon } = require('../helpers/auth');

    const staffRes = await staff.post('/api/notifications/low-stock-alert', {
      products: [{ name: 'Widget', sku: 'WID-1', total_stock: 2 }],
    });
    expect(staffRes.status).toBe(403);

    const anonRes = await anon.post('/api/notifications/low-stock-alert', { products: [] });
    expect(anonRes.status).toBe(401);

    const managerRes = await manager.post('/api/notifications/low-stock-alert', {
      products: [{ name: 'Widget', sku: 'WID-1', total_stock: 2 }],
    });
    expect(managerRes.status).toBe(200);
    expect(managerRes.data.data.notifications.length).toBe(1);
  });

  test('send-email endpoint is restricted to admin only', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');
    const managerRes = await manager.post('/api/notifications/send-email', {
      to: 'someone@example.com', subject: 'Hi', text: 'Hello',
    });
    expect(managerRes.status).toBe(403);

    const staffRes = await staff.post('/api/notifications/send-email', {
      to: 'someone@example.com', subject: 'Hi', text: 'Hello',
    });
    expect(staffRes.status).toBe(403);
  });
});
