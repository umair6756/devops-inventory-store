'use strict';
const db = require('../../../../shared/database/connection');
const { getLimitOffsetClause } = require('../../../../shared/utils/pagination');

class ProductModel {
  static async findAll({ page, limit, offset, search, category_id, supplier_id, status, sortBy, sortOrder }) {
    let w = ['1=1']; let p = [];
    if (search) {
      w.push('(pr.name LIKE ? OR pr.sku LIKE ? OR pr.barcode LIKE ? OR pr.brand LIKE ?)');
      p.push(`%${search}%`,`%${search}%`,`%${search}%`,`%${search}%`);
    }
    if (category_id) { w.push('pr.category_id=?'); p.push(category_id); }
    if (supplier_id) { w.push('pr.supplier_id=?'); p.push(supplier_id); }
    if (status)      { w.push('pr.status=?');       p.push(status); }
    const wStr = w.join(' AND ');
    const pagination = getLimitOffsetClause(limit, offset);
    const [rows, cnt] = await Promise.all([
      db.query(`SELECT pr.*,c.name AS category_name,s.company_name AS supplier_name,
        COALESCE((SELECT SUM(i.quantity_on_hand) FROM inventory i WHERE i.product_id=pr.id),0) AS total_stock,
        (SELECT pi.image_url FROM product_images pi WHERE pi.product_id=pr.id AND pi.is_primary=1 LIMIT 1) AS primary_image
        FROM products pr
        LEFT JOIN categories c ON pr.category_id=c.id
        LEFT JOIN suppliers s ON pr.supplier_id=s.id
        WHERE ${wStr} ORDER BY pr.${sortBy} ${sortOrder} ${pagination}`, p),
      db.query(`SELECT COUNT(*) AS total FROM products pr WHERE ${wStr}`, p),
    ]);
    return { rows, total: cnt[0].total };
  }

  static findById(id) {
    return db.queryOne(`SELECT pr.*,c.name AS category_name,s.company_name AS supplier_name,
      COALESCE((SELECT SUM(i.quantity_on_hand) FROM inventory i WHERE i.product_id=pr.id),0) AS total_stock
      FROM products pr LEFT JOIN categories c ON pr.category_id=c.id
      LEFT JOIN suppliers s ON pr.supplier_id=s.id WHERE pr.id=?`, [id]);
  }
  static findBySku(sku)         { return db.queryOne('SELECT * FROM products WHERE sku=?',     [sku]); }
  static findByBarcode(barcode) { return db.queryOne('SELECT * FROM products WHERE barcode=?', [barcode]); }
  static findBySlug(slug)       { return db.queryOne('SELECT * FROM products WHERE slug=?',    [slug]); }

  static getImages(productId) {
    return db.query('SELECT * FROM product_images WHERE product_id=? ORDER BY sort_order,id', [productId]);
  }
  static async addImage(productId, { image_url, alt_text, sort_order, is_primary }) {
    if (is_primary) await db.query('UPDATE product_images SET is_primary=0 WHERE product_id=?', [productId]);
    const r = await db.query('INSERT INTO product_images (product_id,image_url,alt_text,sort_order,is_primary) VALUES (?,?,?,?,?)',
      [productId, image_url, alt_text || null, sort_order || 0, is_primary ? 1 : 0]);
    return db.queryOne('SELECT * FROM product_images WHERE id=?', [r.insertId]);
  }
  static async deleteImage(imageId) { await db.query('DELETE FROM product_images WHERE id=?', [imageId]); }

  static async create(data, createdBy) {
    const f = ['sku','barcode','name','slug','description','short_description','category_id',
                'supplier_id','brand','unit','cost_price','selling_price','tax_rate','weight','dimensions','is_featured'];
    const cols = f.filter(k => data[k] !== undefined);
    const vals = cols.map(k => data[k] === '' ? null : data[k]);
    cols.push('created_by'); vals.push(createdBy);
    const r = await db.query(`INSERT INTO products (${cols.join(',')}) VALUES (${cols.map(()=>'?').join(',')})`, vals);
    return this.findById(r.insertId);
  }

  static async update(id, data) {
    const allowed = ['sku','barcode','name','slug','description','short_description','category_id',
                     'supplier_id','brand','unit','cost_price','selling_price','tax_rate','weight',
                     'dimensions','thumbnail','status','is_featured'];
    const sets = []; const vals = [];
    Object.entries(data).forEach(([k,v]) => { if (allowed.includes(k)) { sets.push(`${k}=?`); vals.push(v === '' ? null : v); } });
    if (!sets.length) return this.findById(id);
    await db.query(`UPDATE products SET ${sets.join(',')} WHERE id=?`, [...vals, id]);
    return this.findById(id);
  }

  static async delete(id) { await db.query('DELETE FROM products WHERE id=?', [id]); }

  static async getLowStock(threshold = 10) {
    return db.query(`SELECT pr.id,pr.name,pr.sku,pr.thumbnail,
      COALESCE(SUM(i.quantity_on_hand),0) AS total_stock
      FROM products pr LEFT JOIN inventory i ON pr.id=i.product_id
      WHERE pr.status='active' GROUP BY pr.id HAVING total_stock <= ? ORDER BY total_stock`, [threshold]);
  }
}
module.exports = ProductModel;
