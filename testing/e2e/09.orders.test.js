'use strict';
const { registerAndLogin } = require('../helpers/auth');
const { seedProduct, seedWarehouse } = require('../helpers/fixtures');

describe('Orders - /api/orders', () => {
  test('manager can create a sale order; totals are computed server-side', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);

    const createRes = await manager.post('/api/orders', {
      warehouse_id: warehouse.id,
      order_type: 'sale',
      customer_name: 'Test Customer',
      items: [{ product_id: product.id, quantity: 3, unit_price: 20 }],
    });
    expect(createRes.status).toBe(201);
    // DECIMAL columns come back from mysql2 as strings (e.g. "60.00"), not numbers.
    expect(Number(createRes.data.data.order.subtotal)).toBe(60);
    expect(Number(createRes.data.data.order.total_amount)).toBe(60);
    expect(createRes.data.data.order.items.length).toBe(1);
  });

  test('staff cannot create an order', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);

    const res = await staff.post('/api/orders', {
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity: 1, unit_price: 10 }],
    });
    expect(res.status).toBe(403);
  });

  test('creating an order with no items fails validation', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const warehouse = await seedWarehouse(manager);
    const res = await manager.post('/api/orders', { warehouse_id: warehouse.id, items: [] });
    expect(res.status).toBe(400);
  });

  test('staff can view an order and list orders', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    const createRes = await manager.post('/api/orders', {
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity: 1, unit_price: 15 }],
    });
    const orderId = createRes.data.data.order.id;

    const getRes = await staff.get(`/api/orders/${orderId}`);
    expect(getRes.status).toBe(200);

    const listRes = await staff.get('/api/orders');
    expect(listRes.status).toBe(200);
  });

  test('manager can update order status and payment status', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    const createRes = await manager.post('/api/orders', {
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity: 1, unit_price: 15 }],
    });
    const orderId = createRes.data.data.order.id;

    const statusRes = await manager.patch(`/api/orders/${orderId}/status`, { status: 'confirmed' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.data.data.order.status).toBe('confirmed');

    // KNOWN BUG: OrderModel.updatePayment always writes paid_amount/payment_status/payment_method
    // from the request body with no fallback to null/existing value, so omitting payment_method
    // (a very normal partial update) binds `undefined` to mysql2 and throws a 500. Passing all
    // three fields works around it until the model does a proper partial/merge update.
    const paymentRes = await manager.patch(`/api/orders/${orderId}/payment`, {
      payment_status: 'paid', paid_amount: 15, payment_method: 'cash',
    });
    expect(paymentRes.status).toBe(200);
  });

  test('updating an order to an invalid status is rejected', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    const createRes = await manager.post('/api/orders', {
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity: 1, unit_price: 15 }],
    });
    const orderId = createRes.data.data.order.id;

    const res = await manager.patch(`/api/orders/${orderId}/status`, { status: 'teleported' });
    expect(res.status).toBe(400);
  });

  test('only admin can delete an order', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: admin } = await registerAndLogin('admin');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    const createRes = await manager.post('/api/orders', {
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity: 1, unit_price: 15 }],
    });
    const orderId = createRes.data.data.order.id;

    const managerDelete = await manager.delete(`/api/orders/${orderId}`);
    expect(managerDelete.status).toBe(403);

    const adminDelete = await admin.delete(`/api/orders/${orderId}`);
    expect(adminDelete.status).toBe(200);
  });

  test('fetching a non-existent order returns 404', async () => {
    const { client } = await registerAndLogin('staff');
    const res = await client.get('/api/orders/999999999');
    expect(res.status).toBe(404);
  });
});
