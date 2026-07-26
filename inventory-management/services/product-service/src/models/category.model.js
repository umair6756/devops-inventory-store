'use strict';
const db = require('../../../../shared/database/connection');

class CategoryModel {
  static findAll(status) {
    const w = status ? 'WHERE c.status=?' : '';
    const p = status ? [status] : [];
    return db.query(`SELECT c.*,p.name AS parent_name FROM categories c LEFT JOIN categories p ON c.parent_id=p.id ${w} ORDER BY c.name`, p);
  }
  static findById(id) {
    return db.queryOne('SELECT * FROM categories WHERE id=?', [id]);
  }
  static findBySlug(slug) {
    return db.queryOne('SELECT * FROM categories WHERE slug=?', [slug]);
  }
  static async create({ name, slug, description, parent_id, image }) {
    const r = await db.query('INSERT INTO categories (name,slug,description,parent_id,image) VALUES (?,?,?,?,?)',
      [name, slug, description || null, parent_id || null, image || null]);
    return this.findById(r.insertId);
  }
  static async update(id, { name, slug, description, parent_id, image, status }) {
    await db.query('UPDATE categories SET name=?,slug=?,description=?,parent_id=?,image=?,status=? WHERE id=?',
      [name, slug, description, parent_id || null, image || null, status, id]);
    return this.findById(id);
  }
  static async delete(id) {
    await db.query('DELETE FROM categories WHERE id=?', [id]);
  }
}
module.exports = CategoryModel;
