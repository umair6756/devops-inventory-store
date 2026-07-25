'use strict';
const mysql = require('mysql2/promise');
require('dotenv').config();

class Database {
  constructor() { this.pool = null; }

  async connect() {
    if (this.pool) return this.pool;
    this.pool = mysql.createPool({
      host:             process.env.DB_HOST     || 'localhost',
      port:             parseInt(process.env.DB_PORT) || 3306,
      user:             process.env.DB_USER     || 'root',
      password:         process.env.DB_PASSWORD || '',
      database:         process.env.DB_NAME     || 'inventory_management',
      waitForConnections: true,
      connectionLimit:  parseInt(process.env.DB_POOL_MAX) || 10,
      queueLimit:       0,
      timezone:         '+00:00',
      charset:          'utf8mb4',
    });
    const conn = await this.pool.getConnection();
    console.log(`✅ DB connected: ${process.env.DB_NAME}`);
    conn.release();
    return this.pool;
  }

  async query(sql, params = []) {
    if (!this.pool) await this.connect();
    const [rows] = await this.pool.execute(sql, params);
    return rows;
  }

  async queryOne(sql, params = []) {
    const rows = await this.query(sql, params);
    return rows[0] || null;
  }

  async transaction(cb) {
    if (!this.pool) await this.connect();
    const conn = await this.pool.getConnection();
    await conn.beginTransaction();
    try {
      const result = await cb(conn);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async disconnect() {
    if (this.pool) { await this.pool.end(); this.pool = null; }
  }
}

module.exports = new Database();
