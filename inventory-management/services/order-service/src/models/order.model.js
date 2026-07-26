'use strict';
const db = require('../../../../shared/database/connection');
const { getLimitOffsetClause } = require('../../../../shared/utils/pagination');

class OrderModel {
  static generateOrderNumber(prefix = 'ORD') {
    const now = new Date();
    return `${prefix}-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${Math.random().toString(36).substring(2,7).toUpperCase()}`;
  }

  static async findAll({ page, limit, offset, search, status, order_type, warehouse_id, payment_status, sortBy, sortOrder }) {
    let w = ['1=1']; let p = [];
    if (search) { w.push('(o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_email LIKE ?)'); p.push(`%${search}%`,`%${search}%`,`%${search}%`); }
    if (status)         { w.push('o.status=?');         p.push(status); }
    if (order_type)     { w.push('o.order_type=?');     p.push(order_type); }
    if (warehouse_id)   { w.push('o.warehouse_id=?');   p.push(warehouse_id); }
    if (payment_status) { w.push('o.payment_status=?'); p.push(payment_status); }
    const wStr = w.join(' AND ');
    const pagination = getLimitOffsetClause(limit, offset);
    const [rows, cnt] = await Promise.all([
      db.query(`SELECT o.*,wh.name AS warehouse_name,u.name AS created_by_name,
        s.company_name AS supplier_name,
        (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id=o.id) AS item_count
        FROM orders o JOIN warehouses wh ON o.warehouse_id=wh.id JOIN users u ON o.created_by=u.id
        LEFT JOIN suppliers s ON o.supplier_id=s.id
        WHERE ${wStr} ORDER BY o.${sortBy} ${sortOrder} ${pagination}`, p),
      db.query(`SELECT COUNT(*) AS total FROM orders o WHERE ${wStr}`, p),
    ]);
    return { rows, total: cnt[0].total };
  }

  static findById(id) {
    return db.queryOne(`SELECT o.*,wh.name AS warehouse_name,u.name AS created_by_name,s.company_name AS supplier_name
      FROM orders o JOIN warehouses wh ON o.warehouse_id=wh.id JOIN users u ON o.created_by=u.id
      LEFT JOIN suppliers s ON o.supplier_id=s.id WHERE o.id=?`, [id]);
  }

  static getItems(orderId) {
    return db.query(`SELECT oi.*,pr.name AS product_name,pr.sku,pr.thumbnail FROM order_items oi JOIN products pr ON oi.product_id=pr.id WHERE oi.order_id=?`, [orderId]);
  }

  static async create(data, createdBy) {
    const orderNumber = this.generateOrderNumber(data.order_type === 'purchase' ? 'PO' : 'ORD');
    const r = await db.query(`INSERT INTO orders (order_number,order_type,status,customer_name,customer_email,customer_phone,
      supplier_id,warehouse_id,subtotal,tax_amount,discount_amount,shipping_amount,total_amount,
      payment_status,payment_method,shipping_address,notes,due_date,created_by)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [orderNumber, data.order_type||'sale', 'pending', data.customer_name||null, data.customer_email||null,
       data.customer_phone||null, data.supplier_id||null, data.warehouse_id,
       data.subtotal, data.tax_amount||0, data.discount_amount||0, data.shipping_amount||0, data.total_amount,
       data.payment_status||'unpaid', data.payment_method||null, data.shipping_address||null, data.notes||null,
       data.due_date||null, createdBy]);
    return this.findById(r.insertId);
  }

  static async addItems(orderId, items) {
    for (const item of items) {
      await db.query(`INSERT INTO order_items (order_id,product_id,quantity,unit_price,cost_price,discount,tax_rate,total_price,notes) VALUES (?,?,?,?,?,?,?,?,?)`,
        [orderId, item.product_id, item.quantity, item.unit_price, item.cost_price||0, item.discount||0, item.tax_rate||0, item.total_price, item.notes||null]);
    }
  }

  static async updateStatus(id, status, extraFields = {}) {
    const sets = ['status=?']; const params = [status];
    if (status === 'shipped')   { sets.push('shipped_at=NOW()'); }
    if (status === 'delivered') { sets.push('delivered_at=NOW()'); }
    Object.entries(extraFields).forEach(([k,v]) => { sets.push(`${k}=?`); params.push(v); });
    params.push(id);
    await db.query(`UPDATE orders SET ${sets.join(',')} WHERE id=?`, params);
    return this.findById(id);
  }

  static async updatePayment(id, { paid_amount, payment_status, payment_method }) {
    await db.query('UPDATE orders SET paid_amount=?,payment_status=?,payment_method=? WHERE id=?',
      [paid_amount, payment_status, payment_method, id]);
    return this.findById(id);
  }

  static async delete(id) { await db.query('DELETE FROM orders WHERE id=?', [id]); }
}
module.exports = OrderModel;
