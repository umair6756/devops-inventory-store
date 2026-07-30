'use strict';
const db = require('../../../../shared/database/connection');
const { getLimitOffsetClause } = require('../../../../shared/utils/pagination');

class PurchaseOrderModel {
  static generatePONumber() {
    const now = new Date();
    return `PO-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}-${Math.random().toString(36).substring(2,7).toUpperCase()}`;
  }

  static async findAll({ page, limit, offset, search, supplier_id, status, warehouse_id, sortBy, sortOrder }) {
    let w = ['1=1']; let p = [];
    if (search) { w.push('(po.po_number LIKE ? OR s.company_name LIKE ?)'); p.push(`%${search}%`,`%${search}%`); }
    if (supplier_id)  { w.push('po.supplier_id=?');  p.push(supplier_id); }
    if (status)       { w.push('po.status=?');        p.push(status); }
    if (warehouse_id) { w.push('po.warehouse_id=?'); p.push(warehouse_id); }
    const wStr = w.join(' AND ');
    const pagination = getLimitOffsetClause(limit, offset);
    const [rows, cnt] = await Promise.all([
      db.query(`SELECT po.*,s.company_name AS supplier_name,wh.name AS warehouse_name,u.name AS created_by_name,
        (SELECT COUNT(*) FROM purchase_order_items poi WHERE poi.po_id=po.id) AS item_count
        FROM purchase_orders po JOIN suppliers s ON po.supplier_id=s.id JOIN warehouses wh ON po.warehouse_id=wh.id JOIN users u ON po.created_by=u.id
        WHERE ${wStr} ORDER BY po.${sortBy} ${sortOrder} ${pagination}`, p),
      db.query(`SELECT COUNT(*) AS total FROM purchase_orders po JOIN suppliers s ON po.supplier_id=s.id WHERE ${wStr}`, p),
    ]);
    return { rows, total: cnt[0].total };
  }

  static findById(id) {
    return db.queryOne(`SELECT po.*,s.company_name AS supplier_name,wh.name AS warehouse_name,u.name AS created_by_name
      FROM purchase_orders po JOIN suppliers s ON po.supplier_id=s.id JOIN warehouses wh ON po.warehouse_id=wh.id JOIN users u ON po.created_by=u.id WHERE po.id=?`, [id]);
  }

  static getItems(poId) {
    return db.query(`SELECT poi.*,pr.name AS product_name,pr.sku,pr.thumbnail,pr.unit FROM purchase_order_items poi JOIN products pr ON poi.product_id=pr.id WHERE poi.po_id=?`, [poId]);
  }

  static async create({ supplier_id, warehouse_id, items, expected_date, notes }, createdBy) {
    const poNumber = this.generatePONumber();
    let subtotal = 0;
    items.forEach(item => { subtotal += item.quantity_ordered * item.unit_cost; });
    const taxAmount   = 0;
    const totalAmount = subtotal + taxAmount;
    const r = await db.query(`INSERT INTO purchase_orders (po_number,supplier_id,warehouse_id,subtotal,tax_amount,total_amount,expected_date,notes,created_by) VALUES (?,?,?,?,?,?,?,?,?)`,
      [poNumber, supplier_id, warehouse_id, subtotal, taxAmount, totalAmount, expected_date||null, notes||null, createdBy]);
    const poId = r.insertId;
    for (const item of items) {
      await db.query('INSERT INTO purchase_order_items (po_id,product_id,quantity_ordered,unit_cost,total_cost) VALUES (?,?,?,?,?)',
        [poId, item.product_id, item.quantity_ordered, item.unit_cost, item.quantity_ordered * item.unit_cost]);
    }
    return this.findById(poId);
  }

  static async updateStatus(id, status) {
    const extra = status === 'received' ? ',received_at=NOW()' : '';
    await db.query(`UPDATE purchase_orders SET status=?${extra} WHERE id=?`, [status, id]);
    return this.findById(id);
  }

  static async delete(id) { await db.query('DELETE FROM purchase_orders WHERE id=?', [id]); }
}
module.exports = PurchaseOrderModel;
