'use strict';
const { registerAndLogin } = require('../helpers/auth');
const { seedProduct, seedWarehouse, seedSupplier } = require('../helpers/fixtures');

describe('Purchase orders - /api/purchase-orders', () => {
  async function seedAll(manager) {
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    const supplier = await seedSupplier(manager);
    return { product, warehouse, supplier };
  }

  test('manager can create a purchase order and read it back with items', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product, warehouse, supplier } = await seedAll(manager);

    const createRes = await manager.post('/api/purchase-orders', {
      supplier_id: supplier.id,
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity_ordered: 20, unit_cost: 8.5 }],
    });
    expect(createRes.status).toBe(201);
    const poId = createRes.data.data.purchase_order.id;

    const getRes = await manager.get(`/api/purchase-orders/${poId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.data.data.purchase_order.items.length).toBe(1);
  });

  test('staff cannot create a purchase order', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');
    const { product, warehouse, supplier } = await seedAll(manager);

    const res = await staff.post('/api/purchase-orders', {
      supplier_id: supplier.id,
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity_ordered: 5, unit_cost: 8.5 }],
    });
    expect(res.status).toBe(403);
  });

  test('creating a purchase order with no items fails validation', async () => {
    // KNOWN BUG: purchaseOrder.routes.js never wires up purchaseOrderRules/validate from
    // supplier.validator.js (exported but unused) and purchaseOrder.controller#create does no
    // manual check either (unlike order.controller, which checks `items.length` by hand), so an
    // empty items array is silently accepted and creates a PO with zero line items (201) instead
    // of being rejected. This test asserts the CORRECT behavior and will stay red until the
    // validation middleware is added to the route.
    const { client: manager } = await registerAndLogin('manager');
    const { warehouse, supplier } = await seedAll(manager);
    const res = await manager.post('/api/purchase-orders', {
      supplier_id: supplier.id, warehouse_id: warehouse.id, items: [],
    });
    expect(res.status).toBe(400);
  });

  test('manager can update a purchase order status', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product, warehouse, supplier } = await seedAll(manager);
    const createRes = await manager.post('/api/purchase-orders', {
      supplier_id: supplier.id,
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity_ordered: 10, unit_cost: 3 }],
    });
    const poId = createRes.data.data.purchase_order.id;

    const statusRes = await manager.patch(`/api/purchase-orders/${poId}/status`, { status: 'sent' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.data.data.purchase_order.status).toBe('sent');
  });

  test('only admin can delete a purchase order', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: admin } = await registerAndLogin('admin');
    const { product, warehouse, supplier } = await seedAll(manager);
    const createRes = await manager.post('/api/purchase-orders', {
      supplier_id: supplier.id,
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity_ordered: 3, unit_cost: 2 }],
    });
    const poId = createRes.data.data.purchase_order.id;

    const managerDelete = await manager.delete(`/api/purchase-orders/${poId}`);
    expect(managerDelete.status).toBe(403);

    const adminDelete = await admin.delete(`/api/purchase-orders/${poId}`);
    expect(adminDelete.status).toBe(200);
  });

  test('list supports filtering by supplier_id', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product, warehouse, supplier } = await seedAll(manager);
    await manager.post('/api/purchase-orders', {
      supplier_id: supplier.id,
      warehouse_id: warehouse.id,
      items: [{ product_id: product.id, quantity_ordered: 1, unit_cost: 1 }],
    });

    const res = await manager.get('/api/purchase-orders', { params: { supplier_id: supplier.id } });
    expect(res.status).toBe(200);
    expect(res.data.data.every((po) => po.supplier_id === supplier.id)).toBe(true);
  });
});
