'use strict';
const db = require('../../../../shared/database/connection');
const { getLimitOffsetClause } = require('../../../../shared/utils/pagination');

class InventoryModel {
  static async findAll({ page, limit, offset, search, warehouse_id, low_stock, sortBy, sortOrder }) {
    let w = ['1=1']; let p = [];
    if (search) { w.push('(pr.name LIKE ? OR pr.sku LIKE ?)'); p.push(`%${search}%`,`%${search}%`); }
    if (warehouse_id) { w.push('i.warehouse_id=?'); p.push(warehouse_id); }
    if (low_stock === 'true') { w.push('i.quantity_on_hand <= i.reorder_level'); }
    const wStr = w.join(' AND ');
    const pagination = getLimitOffsetClause(limit, offset);
    const [rows, cnt] = await Promise.all([
      db.query(`SELECT i.*,pr.name AS product_name,pr.sku,pr.thumbnail,
        pr.selling_price,pr.cost_price,pr.unit,
        wh.name AS warehouse_name,wh.code AS warehouse_code,
        (i.quantity_on_hand - i.quantity_reserved) AS quantity_available
        FROM inventory i
        JOIN products pr  ON i.product_id=pr.id
        JOIN warehouses wh ON i.warehouse_id=wh.id
        WHERE ${wStr} ORDER BY ${sortBy} ${sortOrder} ${pagination}`, p),
      db.query(`SELECT COUNT(*) AS total FROM inventory i JOIN products pr ON i.product_id=pr.id WHERE ${wStr}`, p),
    ]);
    return { rows, total: cnt[0].total };
  }

  static findByProduct(productId, warehouseId) {
    const w = warehouseId ? 'AND i.warehouse_id=?' : '';
    const p = warehouseId ? [productId, warehouseId] : [productId];
    return db.query(`SELECT i.*,wh.name AS warehouse_name,(i.quantity_on_hand-i.quantity_reserved) AS quantity_available
      FROM inventory i JOIN warehouses wh ON i.warehouse_id=wh.id
      WHERE i.product_id=? ${w}`, p);
  }

  static findOne(productId, warehouseId) {
    return db.queryOne('SELECT * FROM inventory WHERE product_id=? AND warehouse_id=?', [productId, warehouseId]);
  }

  static async upsertStock(productId, warehouseId, quantityChange, conn) {
    const exec = conn ? (s, p) => conn.execute(s, p).then(([rows]) => rows) : (s, p) => db.query(s, p);
    const [existing] = await exec('SELECT * FROM inventory WHERE product_id=? AND warehouse_id=?', [productId, warehouseId]);
    if (existing) {
      await exec('UPDATE inventory SET quantity_on_hand=quantity_on_hand+? WHERE product_id=? AND warehouse_id=?',
        [quantityChange, productId, warehouseId]);
    } else {
      await exec('INSERT INTO inventory (product_id,warehouse_id,quantity_on_hand) VALUES (?,?,?)',
        [productId, warehouseId, Math.max(0, quantityChange)]);
    }
  }

  static async adjustStock(productId, warehouseId, newQty, conn) {
    const exec = conn ? (s, p) => conn.execute(s, p).then(([rows]) => rows) : (s, p) => db.query(s, p);
    await exec('INSERT INTO inventory (product_id,warehouse_id,quantity_on_hand) VALUES (?,?,?) ON DUPLICATE KEY UPDATE quantity_on_hand=?',
      [productId, warehouseId, newQty, newQty]);
  }

  static async updateSettings(productId, warehouseId, { reorder_level, reorder_quantity, max_stock_level, location }) {
    await db.query('UPDATE inventory SET reorder_level=?,reorder_quantity=?,max_stock_level=?,location=? WHERE product_id=? AND warehouse_id=?',
      [reorder_level, reorder_quantity, max_stock_level || null, location || null, productId, warehouseId]);
    return this.findOne(productId, warehouseId);
  }
}
module.exports = InventoryModel;
