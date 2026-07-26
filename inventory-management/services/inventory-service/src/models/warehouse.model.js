'use strict';
const db = require('../../../../shared/database/connection');
class WarehouseModel {
  static findAll() {
    return db.query(`SELECT w.*,u.name AS manager_name FROM warehouses w LEFT JOIN users u ON w.manager_id=u.id ORDER BY w.name`);
  }
  static findById(id) {
    return db.queryOne('SELECT w.*,u.name AS manager_name FROM warehouses w LEFT JOIN users u ON w.manager_id=u.id WHERE w.id=?', [id]);
  }
  static findByCode(code) { return db.queryOne('SELECT * FROM warehouses WHERE code=?', [code]); }
  static async create({ code, name, address, city, country, manager_id, phone }) {
    const r = await db.query('INSERT INTO warehouses (code,name,address,city,country,manager_id,phone) VALUES (?,?,?,?,?,?,?)',
      [code, name, address||null, city||null, country||'Pakistan', manager_id||null, phone||null]);
    return this.findById(r.insertId);
  }
  static async update(id, { code, name, address, city, country, manager_id, phone, status }) {
    await db.query('UPDATE warehouses SET code=?,name=?,address=?,city=?,country=?,manager_id=?,phone=?,status=? WHERE id=?',
      [code, name, address||null, city||null, country||'Pakistan', manager_id||null, phone||null, status, id]);
    return this.findById(id);
  }
  static async delete(id) { await db.query('DELETE FROM warehouses WHERE id=?', [id]); }
}
module.exports = WarehouseModel;
