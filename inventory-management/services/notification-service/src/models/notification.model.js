'use strict';
const db = require('../../../../shared/database/connection');
const { getLimitOffsetClause } = require('../../../../shared/utils/pagination');
class NotificationModel {
  static async findAll({ user_id, is_read, page, limit, offset }) {
    let w = ['1=1']; let p = [];
    const orNull = `(user_id=? OR user_id IS NULL)`;
    if (user_id) { w.push(orNull); p.push(user_id); }
    if (is_read !== undefined && is_read !== '') { w.push('is_read=?'); p.push(+is_read); }
    const wStr = w.join(' AND ');
    const pagination = getLimitOffsetClause(limit, offset);
    const [rows, cnt] = await Promise.all([
      db.query(`SELECT * FROM notifications WHERE ${wStr} ORDER BY created_at DESC ${pagination}`, p),
      db.query(`SELECT COUNT(*) AS total FROM notifications WHERE ${wStr}`, p),
    ]);
    return { rows, total: cnt[0].total };
  }
  static countUnread(userId) {
    return db.queryOne('SELECT COUNT(*) AS count FROM notifications WHERE (user_id=? OR user_id IS NULL) AND is_read=0', [userId]);
  }
  static async create({ user_id, type, category, title, message, data }) {
    const r = await db.query('INSERT INTO notifications (user_id,type,category,title,message,data) VALUES (?,?,?,?,?,?)',
      [user_id||null, type||'info', category||'general', title, message, data ? JSON.stringify(data) : null]);
    return db.queryOne('SELECT * FROM notifications WHERE id=?', [r.insertId]);
  }
  static async markRead(id, userId) {
    await db.query('UPDATE notifications SET is_read=1,read_at=NOW() WHERE id=? AND (user_id=? OR user_id IS NULL)', [id, userId]);
  }
  static async markAllRead(userId) {
    await db.query('UPDATE notifications SET is_read=1,read_at=NOW() WHERE (user_id=? OR user_id IS NULL) AND is_read=0', [userId]);
  }
  static async delete(id) { await db.query('DELETE FROM notifications WHERE id=?', [id]); }
}
module.exports = NotificationModel;
