'use strict';
const db = require('../../../../shared/database/connection');
const { getLimitOffsetClause } = require('../../../../shared/utils/pagination');

class StockTransactionModel {
  static generateRef() {
    return 'TXN-' + Date.now() + '-' + Math.random().toString(36).substring(2,6).toUpperCase();
  }

  static async findAll({ page, limit, offset, search, product_id, warehouse_id, type, sortBy, sortOrder }) {
    let w = ['1=1']; let p = [];
    if (search) { w.push('(pr.name LIKE ? OR st.reference_no LIKE ?)'); p.push(`%${search}%`,`%${search}%`); }
    if (product_id)   { w.push('st.product_id=?');   p.push(product_id); }
    if (warehouse_id) { w.push('st.warehouse_id=?'); p.push(warehouse_id); }
    if (type)         { w.push('st.type=?');          p.push(type); }
    const wStr = w.join(' AND ');
    const pagination = getLimitOffsetClause(limit, offset);
    const [rows, cnt] = await Promise.all([
      db.query(`SELECT st.*,pr.name AS product_name,pr.sku,
        wh.name AS warehouse_name,u.name AS created_by_name
        FROM stock_transactions st
        JOIN products pr    ON st.product_id=pr.id
        JOIN warehouses wh  ON st.warehouse_id=wh.id
        JOIN users u        ON st.created_by=u.id
        WHERE ${wStr} ORDER BY st.${sortBy} ${sortOrder} ${pagination}`, p),
      db.query(`SELECT COUNT(*) AS total FROM stock_transactions st JOIN products pr ON st.product_id=pr.id WHERE ${wStr}`, p),
    ]);
    return { rows, total: cnt[0].total };
  }

  static async create({ product_id, warehouse_id, type, quantity, unit_cost, notes, reference_id, reference_type }, createdBy, conn) {
    const exec = conn ? (s, p) => conn.execute(s, p).then(([rows]) => rows) : (s, p) => db.query(s, p);
    const [inv] = await exec('SELECT quantity_on_hand FROM inventory WHERE product_id=? AND warehouse_id=?', [product_id, warehouse_id]);
    const before = inv ? inv.quantity_on_hand : 0;
    const after  = before + quantity;
    const ref    = this.generateRef();
    const total  = unit_cost ? Math.abs(quantity) * unit_cost : null;
    await exec(`INSERT INTO stock_transactions (reference_no,product_id,warehouse_id,type,quantity,quantity_before,quantity_after,unit_cost,total_cost,reference_id,reference_type,notes,created_by)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [ref, product_id, warehouse_id, type, quantity, before, after, unit_cost||null, total, reference_id||null, reference_type||null, notes||null, createdBy]);
    return { reference_no: ref, quantity_before: before, quantity_after: after };
  }
}
module.exports = StockTransactionModel;
