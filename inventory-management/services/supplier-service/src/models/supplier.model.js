'use strict';
const db = require('../../../../shared/database/connection');
const { getLimitOffsetClause } = require('../../../../shared/utils/pagination');

class SupplierModel {
  static async findAll({ page, limit, offset, search, status, sortBy, sortOrder }) {
    let w = ['1=1']; let p = [];
    if (search) { w.push('(s.company_name LIKE ? OR s.contact_person LIKE ? OR s.email LIKE ? OR s.code LIKE ?)'); p.push(`%${search}%`,`%${search}%`,`%${search}%`,`%${search}%`); }
    if (status) { w.push('s.status=?'); p.push(status); }
    const wStr = w.join(' AND ');
    const pagination = getLimitOffsetClause(limit, offset);
    const [rows, cnt] = await Promise.all([
      db.query(`SELECT s.*,u.name AS created_by_name,
        (SELECT COUNT(*) FROM purchase_orders po WHERE po.supplier_id=s.id) AS total_orders
        FROM suppliers s JOIN users u ON s.created_by=u.id WHERE ${wStr} ORDER BY s.${sortBy} ${sortOrder} ${pagination}`, p),
      db.query(`SELECT COUNT(*) AS total FROM suppliers s WHERE ${wStr}`, p),
    ]);
    return { rows, total: cnt[0].total };
  }

  static findById(id) {
    return db.queryOne(`SELECT s.*,u.name AS created_by_name FROM suppliers s JOIN users u ON s.created_by=u.id WHERE s.id=?`, [id]);
  }
  static findByCode(code) { return db.queryOne('SELECT * FROM suppliers WHERE code=?', [code]); }
  static findByEmail(email){ return db.queryOne('SELECT * FROM suppliers WHERE email=?', [email]); }

  static async create(data, createdBy) {
    const f = ['code','company_name','contact_person','email','phone','address','city','country','tax_number','payment_terms','credit_limit','rating','notes'];
    const cols = f.filter(k => data[k] !== undefined);
    const vals = cols.map(k => data[k]);
    cols.push('created_by'); vals.push(createdBy);
    const r = await db.query(`INSERT INTO suppliers (${cols.join(',')}) VALUES (${cols.map(()=>'?').join(',')})`, vals);
    return this.findById(r.insertId);
  }

  static async update(id, data) {
    const allowed = ['company_name','contact_person','email','phone','address','city','country','tax_number','payment_terms','credit_limit','status','rating','notes'];
    const sets = []; const vals = [];
    Object.entries(data).forEach(([k,v]) => { if (allowed.includes(k)) { sets.push(`${k}=?`); vals.push(v); } });
    if (!sets.length) return this.findById(id);
    await db.query(`UPDATE suppliers SET ${sets.join(',')} WHERE id=?`, [...vals, id]);
    return this.findById(id);
  }

  static async delete(id) { await db.query('DELETE FROM suppliers WHERE id=?', [id]); }

  static async getPurchaseHistory(supplierId) {
    return db.query(`SELECT po.po_number,po.status,po.total_amount,po.created_at,wh.name AS warehouse_name
      FROM purchase_orders po JOIN warehouses wh ON po.warehouse_id=wh.id
      WHERE po.supplier_id=? ORDER BY po.created_at DESC LIMIT 20`, [supplierId]);
  }
}
module.exports = SupplierModel;
