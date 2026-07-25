'use strict';
const db = require('../../../../shared/database/connection');
const { getLimitOffsetClause } = require('../../../../shared/utils/pagination');

class UserModel {
  static async findAll({ page, limit, offset, search, role, status, sortBy, sortOrder }) {
    let where = ['1=1']; let params = [];
    if (search) {
      where.push('(name LIKE ? OR email LIKE ? OR phone LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (role)   { where.push('role = ?');   params.push(role); }
    if (status) { where.push('status = ?'); params.push(status); }
    const whereStr = where.join(' AND ');
    const pagination = getLimitOffsetClause(limit, offset);
    const [rows, countRows] = await Promise.all([
      db.query(`SELECT id,uuid,name,email,role,status,avatar,phone,last_login,created_at,updated_at FROM users WHERE ${whereStr} ORDER BY ${sortBy} ${sortOrder} ${pagination}`, params),
      db.query(`SELECT COUNT(*) AS total FROM users WHERE ${whereStr}`, params),
    ]);
    return { rows, total: countRows[0].total };
  }

  static findById(id) {
    return db.queryOne('SELECT id,uuid,name,email,role,status,avatar,phone,last_login,created_at,updated_at FROM users WHERE id=?', [id]);
  }
  static findByEmail(email) {
    return db.queryOne('SELECT * FROM users WHERE email=?', [email]);
  }
  static async create({ name, email, password, role, phone }) {
    const result = await db.query('INSERT INTO users (name,email,password,role,phone) VALUES (?,?,?,?,?)', [name, email, password, role || 'staff', phone || null]);
    return this.findById(result.insertId);
  }
  static async update(id, fields) {
    const allowed = ['name','email','role','status','phone','avatar'];
    const sets = []; const params = [];
    Object.entries(fields).forEach(([k, v]) => { if (allowed.includes(k)) { sets.push(`${k}=?`); params.push(v); } });
    if (!sets.length) return null;
    await db.query(`UPDATE users SET ${sets.join(',')} WHERE id=?`, [...params, id]);
    return this.findById(id);
  }
  static async updatePassword(id, hashedPassword) {
    await db.query('UPDATE users SET password=? WHERE id=?', [hashedPassword, id]);
  }
  static async updateLastLogin(id) {
    await db.query('UPDATE users SET last_login=NOW() WHERE id=?', [id]);
  }
  static async delete(id) {
    await db.query('DELETE FROM users WHERE id=?', [id]);
  }
  static async saveRefreshToken(userId, token, expiresAt) {
    await db.query('INSERT INTO refresh_tokens (user_id,token,expires_at) VALUES (?,?,?)', [userId, token, expiresAt]);
  }
  static findRefreshToken(token) {
    return db.queryOne('SELECT * FROM refresh_tokens WHERE token=? AND expires_at > NOW()', [token]);
  }
  static async deleteRefreshToken(token) {
    await db.query('DELETE FROM refresh_tokens WHERE token=?', [token]);
  }
  static async deleteAllUserTokens(userId) {
    await db.query('DELETE FROM refresh_tokens WHERE user_id=?', [userId]);
  }
}
module.exports = UserModel;
