'use strict';

/**
 * Unique-ish suffix so repeated test runs don't collide on unique columns (email, sku, code, etc).
 * Kept short (~11 chars, base36) since some columns are VARCHAR(20) (e.g. warehouses.code, suppliers.code).
 */
function uniqueSuffix() {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;
}

function randomUser(role = 'staff', overrides = {}) {
  const suffix = uniqueSuffix();
  return {
    name: `Test ${role} ${suffix}`,
    email: `test.${role}.${suffix}@example.com`,
    password: 'Passw0rd123',
    role,
    ...overrides,
  };
}

function randomCategory(overrides = {}) {
  const suffix = uniqueSuffix();
  return {
    name: `Category ${suffix}`,
    description: 'E2E test category',
    status: 'active',
    ...overrides,
  };
}

function randomProduct(categoryId, overrides = {}) {
  const suffix = uniqueSuffix();
  return {
    sku: `SKU-${suffix}`,
    name: `Product ${suffix}`,
    description: 'E2E test product',
    category_id: categoryId,
    unit: 'piece',
    cost_price: 10.5,
    selling_price: 19.99,
    tax_rate: 5,
    status: 'active',
    ...overrides,
  };
}

function randomWarehouse(overrides = {}) {
  const suffix = uniqueSuffix();
  return {
    code: `WH-${suffix}`,
    name: `Warehouse ${suffix}`,
    address: '123 Test Street',
    city: 'Karachi',
    country: 'Pakistan',
    phone: '03001234567',
    status: 'active',
    ...overrides,
  };
}

function randomSupplier(overrides = {}) {
  const suffix = uniqueSuffix();
  return {
    code: `SUP-${suffix}`,
    company_name: `Supplier Co ${suffix}`,
    contact_person: 'Jane Doe',
    email: `supplier.${suffix}@example.com`,
    phone: '03001234567',
    payment_terms: 30,
    credit_limit: 100000,
    rating: 4.5,
    ...overrides,
  };
}

module.exports = {
  uniqueSuffix,
  randomUser,
  randomCategory,
  randomProduct,
  randomWarehouse,
  randomSupplier,
};
