'use strict';
const { registerAndLogin } = require('../helpers/auth');
const { seedProduct, seedWarehouse } = require('../helpers/fixtures');

describe('Inventory & stock transactions', () => {
  // KNOWN CRITICAL BUG affecting add/remove/adjust below: inside db.transaction(conn => ...),
  // InventoryModel.upsertStock and StockTransactionModel.create call a local `exec` helper that
  // uses `conn.execute(sql, params)` when a transaction connection is passed, vs. `db.query(...)`
  // otherwise. `conn.execute()` resolves to `[rows, fields]` (mysql2's raw return shape), but
  // `db.query()` already unwraps that down to just `rows`. Both model methods destructure the
  // result the `db.query()` way (e.g. `const [existing] = await exec(...)`), so when running
  // inside a transaction `existing`/`inv` actually ends up bound to the *rows array itself*
  // (truthy even when empty), not a row object. Concretely:
  //   - upsertStock always takes the "row exists" (UPDATE) branch, even on first insert, so the
  //     inventory row is silently never created and quantity_on_hand never actually changes.
  //   - StockTransactionModel.create reads `inv.quantity_on_hand` off that array (undefined),
  //     computes quantity_after = undefined + quantity = NaN, and binds `quantity_before:
  //     undefined` into the INSERT, which mysql2 rejects with "Bind parameters must not contain
  //     undefined" - so the whole transaction throws and every add/remove/adjust call 500s.
  // These tests assert the CORRECT behavior and will stay red until upsertStock/
  // StockTransactionModel.create unwrap `conn.execute()` the same way db.query() does.
  test('manager can add stock, staff can view inventory levels', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);

    const addRes = await manager.post('/api/inventory/add', {
      product_id: product.id,
      warehouse_id: warehouse.id,
      quantity: 100,
      unit_cost: 5,
      notes: 'initial stock',
    });
    expect(addRes.status).toBe(200);
    expect(addRes.data.data.inventory.quantity_on_hand).toBe(100);

    const listRes = await staff.get('/api/inventory', { params: { warehouse_id: warehouse.id } });
    expect(listRes.status).toBe(200);

    const byProductRes = await staff.get(`/api/inventory/product/${product.id}`);
    expect(byProductRes.status).toBe(200);
  });

  test('staff cannot add stock (manager/admin only)', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { client: staff } = await registerAndLogin('staff');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);

    const res = await staff.post('/api/inventory/add', {
      product_id: product.id, warehouse_id: warehouse.id, quantity: 10,
    });
    expect(res.status).toBe(403);
  });

  test('adding a non-positive quantity is rejected', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    const res = await manager.post('/api/inventory/add', {
      product_id: product.id, warehouse_id: warehouse.id, quantity: 0,
    });
    expect(res.status).toBe(400);
  });

  test('removing more stock than available is rejected', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    await manager.post('/api/inventory/add', { product_id: product.id, warehouse_id: warehouse.id, quantity: 5 });

    const res = await manager.post('/api/inventory/remove', {
      product_id: product.id, warehouse_id: warehouse.id, quantity: 999,
    });
    expect(res.status).toBe(400);
  });

  test('remove stock reduces quantity_on_hand and records a stock transaction', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    await manager.post('/api/inventory/add', { product_id: product.id, warehouse_id: warehouse.id, quantity: 50 });

    const removeRes = await manager.post('/api/inventory/remove', {
      product_id: product.id, warehouse_id: warehouse.id, quantity: 20, notes: 'sold',
    });
    expect(removeRes.status).toBe(200);
    expect(removeRes.data.data.inventory.quantity_on_hand).toBe(30);

    const txns = await manager.get('/api/stock-transactions');
    expect(txns.status).toBe(200);
    expect(Array.isArray(txns.data.data)).toBe(true);
  });

  test('adjust stock sets an exact quantity and logs an adjustment transaction', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    await manager.post('/api/inventory/add', { product_id: product.id, warehouse_id: warehouse.id, quantity: 10 });

    const adjustRes = await manager.post('/api/inventory/adjust', {
      product_id: product.id, warehouse_id: warehouse.id, new_quantity: 42, notes: 'stock count correction',
    });
    expect(adjustRes.status).toBe(200);
    expect(adjustRes.data.data.inventory.quantity_on_hand).toBe(42);
  });

  test('manager can update per-warehouse reorder settings for a product', async () => {
    const { client: manager } = await registerAndLogin('manager');
    const { product } = await seedProduct(manager);
    const warehouse = await seedWarehouse(manager);
    await manager.post('/api/inventory/add', { product_id: product.id, warehouse_id: warehouse.id, quantity: 10 });

    const res = await manager.put(
      `/api/inventory/${product.id}/warehouse/${warehouse.id}/settings`,
      { reorder_level: 15, reorder_quantity: 60 }
    );
    expect(res.status).toBe(200);
  });

  test('stock-transactions list requires authentication', async () => {
    const { anon } = require('../helpers/auth');
    const res = await anon.get('/api/stock-transactions');
    expect(res.status).toBe(401);
  });
});
