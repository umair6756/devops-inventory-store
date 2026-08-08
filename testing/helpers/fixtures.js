'use strict';
const { randomCategory, randomProduct, randomWarehouse, randomSupplier } = require('./testData');

/** Creates a category + product using a manager-authenticated client. Returns ids. */
async function seedProduct(managerClient, productOverrides = {}) {
  const catRes = await managerClient.post('/api/categories', randomCategory());
  if (catRes.status !== 201) throw new Error(`Failed to seed category: ${JSON.stringify(catRes.data)}`);
  const categoryId = catRes.data.data.category.id;

  const prodRes = await managerClient.post('/api/products', randomProduct(categoryId, productOverrides));
  if (prodRes.status !== 201) throw new Error(`Failed to seed product: ${JSON.stringify(prodRes.data)}`);

  return { categoryId, product: prodRes.data.data.product };
}

async function seedWarehouse(managerClient, overrides = {}) {
  const res = await managerClient.post('/api/warehouses', randomWarehouse(overrides));
  if (res.status !== 201) throw new Error(`Failed to seed warehouse: ${JSON.stringify(res.data)}`);
  return res.data.data.warehouse;
}

async function seedSupplier(managerClient, overrides = {}) {
  const res = await managerClient.post('/api/suppliers', randomSupplier(overrides));
  if (res.status !== 201) throw new Error(`Failed to seed supplier: ${JSON.stringify(res.data)}`);
  return res.data.data.supplier;
}

module.exports = { seedProduct, seedWarehouse, seedSupplier };
