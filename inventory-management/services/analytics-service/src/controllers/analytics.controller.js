'use strict';
const db = require('../../../../shared/database/connection');
const ApiResponse = require('../../../../shared/utils/response');
const { getLimitOffsetClause } = require('../../../../shared/utils/pagination');

exports.getDashboard = async (req, res, next) => {
  try {
    const [
      totalProducts, totalOrders, totalRevenue, lowStock,
      recentOrders, topProducts, stockValue, ordersByStatus,
      revenueByMonth, categoryBreakdown,
    ] = await Promise.all([
      db.queryOne('SELECT COUNT(*) AS count FROM products WHERE status="active"'),
      db.queryOne('SELECT COUNT(*) AS count FROM orders WHERE status NOT IN ("cancelled")'),
      db.queryOne('SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE payment_status="paid"'),
      db.queryOne(`SELECT COUNT(*) AS count FROM inventory i JOIN products p ON i.product_id=p.id WHERE i.quantity_on_hand <= i.reorder_level AND p.status='active'`),
      db.query(`SELECT o.id,o.order_number,o.customer_name,o.total_amount,o.status,o.created_at FROM orders o ORDER BY o.created_at DESC LIMIT 5`),
      db.query(`SELECT p.id,p.name,p.sku,p.thumbnail,COALESCE(SUM(oi.quantity),0) AS total_sold,COALESCE(SUM(oi.total_price),0) AS revenue
        FROM products p LEFT JOIN order_items oi ON p.id=oi.product_id LEFT JOIN orders o ON oi.order_id=o.id AND o.status='delivered'
        GROUP BY p.id ORDER BY total_sold DESC LIMIT 10`),
      db.queryOne(`SELECT COALESCE(SUM(i.quantity_on_hand * p.cost_price),0) AS total_value FROM inventory i JOIN products p ON i.product_id=p.id`),
      db.query(`SELECT status,COUNT(*) AS count,COALESCE(SUM(total_amount),0) AS total FROM orders GROUP BY status`),
      db.query(`SELECT DATE_FORMAT(created_at,'%Y-%m') AS month,COALESCE(SUM(total_amount),0) AS revenue,COUNT(*) AS orders
        FROM orders WHERE status NOT IN ('cancelled') AND created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
        GROUP BY month ORDER BY month`),
      db.query(`SELECT c.name AS category,COUNT(p.id) AS product_count,COALESCE(SUM(i.quantity_on_hand),0) AS total_stock
        FROM categories c LEFT JOIN products p ON c.id=p.category_id LEFT JOIN inventory i ON p.id=i.product_id
        GROUP BY c.id ORDER BY product_count DESC`),
    ]);

    return ApiResponse.success(res, {
      summary: {
        total_products: totalProducts.count,
        total_orders:   totalOrders.count,
        total_revenue:  parseFloat(totalRevenue.total),
        low_stock_items: lowStock.count,
        stock_value:    parseFloat(stockValue.total_value),
      },
      recent_orders:      recentOrders,
      top_products:       topProducts,
      orders_by_status:   ordersByStatus,
      revenue_by_month:   revenueByMonth,
      category_breakdown: categoryBreakdown,
    }, 'Dashboard analytics');
  } catch (e) { next(e); }
};

exports.getSalesReport = async (req, res, next) => {
  try {
    const { from, to, group_by = 'day' } = req.query;
    const startDate = from || new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString().slice(0,10);
    const endDate   = to   || new Date().toISOString().slice(0,10);
    const fmt = group_by === 'month' ? '%Y-%m' : group_by === 'week' ? '%Y-%u' : '%Y-%m-%d';
    const [sales, topItems, paymentBreakdown] = await Promise.all([
      db.query(`SELECT DATE_FORMAT(created_at,'${fmt}') AS period,
        COUNT(*) AS order_count,COALESCE(SUM(total_amount),0) AS revenue,
        COALESCE(SUM(discount_amount),0) AS discounts,COALESCE(SUM(tax_amount),0) AS taxes
        FROM orders WHERE status NOT IN ('cancelled') AND created_at BETWEEN ? AND DATE_ADD(?,INTERVAL 1 DAY)
        GROUP BY period ORDER BY period`, [startDate, endDate]),
      db.query(`SELECT p.name,p.sku,SUM(oi.quantity) AS qty_sold,SUM(oi.total_price) AS revenue
        FROM order_items oi JOIN products p ON oi.product_id=p.id JOIN orders o ON oi.order_id=o.id
        WHERE o.status NOT IN ('cancelled') AND o.created_at BETWEEN ? AND DATE_ADD(?,INTERVAL 1 DAY)
        GROUP BY p.id ORDER BY qty_sold DESC LIMIT 20`, [startDate, endDate]),
      db.query(`SELECT payment_method,COUNT(*) AS count,SUM(total_amount) AS total FROM orders
        WHERE payment_status='paid' AND created_at BETWEEN ? AND DATE_ADD(?,INTERVAL 1 DAY)
        GROUP BY payment_method`, [startDate, endDate]),
    ]);
    return ApiResponse.success(res, { period: { from: startDate, to: endDate }, sales, top_items: topItems, payment_breakdown: paymentBreakdown });
  } catch (e) { next(e); }
};

exports.getInventoryReport = async (req, res, next) => {
  try {
    const threshold = parseInt(req.query.threshold) || parseInt(process.env.LOW_STOCK_THRESHOLD) || 10;
    const [overview, lowStockItems, warehouseBreakdown, topMovers] = await Promise.all([
      db.queryOne(`SELECT COUNT(DISTINCT product_id) AS total_products,COALESCE(SUM(quantity_on_hand),0) AS total_units,
        COALESCE(SUM(quantity_on_hand * p.cost_price),0) AS total_value FROM inventory i JOIN products p ON i.product_id=p.id`),
      db.query(`SELECT p.name,p.sku,p.thumbnail,i.quantity_on_hand,i.reorder_level,i.location,wh.name AS warehouse
        FROM inventory i JOIN products p ON i.product_id=p.id JOIN warehouses wh ON i.warehouse_id=wh.id
        WHERE i.quantity_on_hand <= ? ORDER BY i.quantity_on_hand`, [threshold]),
      db.query(`SELECT wh.name,wh.code,COUNT(i.product_id) AS products,COALESCE(SUM(i.quantity_on_hand),0) AS total_units,
        COALESCE(SUM(i.quantity_on_hand*p.cost_price),0) AS stock_value
        FROM warehouses wh LEFT JOIN inventory i ON wh.id=i.warehouse_id LEFT JOIN products p ON i.product_id=p.id
        GROUP BY wh.id ORDER BY stock_value DESC`),
      db.query(`SELECT p.name,p.sku,SUM(ABS(st.quantity)) AS movement,st.type
        FROM stock_transactions st JOIN products p ON st.product_id=p.id
        WHERE st.created_at >= DATE_SUB(NOW(),INTERVAL 30 DAY)
        GROUP BY p.id,st.type ORDER BY movement DESC LIMIT 20`),
    ]);
    return ApiResponse.success(res, { overview, low_stock_items: lowStockItems, warehouse_breakdown: warehouseBreakdown, top_movers: topMovers });
  } catch (e) { next(e); }
};

exports.getSupplierReport = async (req, res, next) => {
  try {
    const suppliers = await db.query(`SELECT s.company_name,s.code,s.status,s.rating,
      COUNT(po.id) AS total_orders,COALESCE(SUM(po.total_amount),0) AS total_spend,
      MAX(po.created_at) AS last_order_date
      FROM suppliers s LEFT JOIN purchase_orders po ON s.id=po.supplier_id GROUP BY s.id ORDER BY total_spend DESC`);
    return ApiResponse.success(res, { suppliers });
  } catch (e) { next(e); }
};

exports.getActivityLog = async (req, res, next) => {
  try {
    const limit  = Math.min(parseInt(req.query.limit) || 50, 200);
    const offset = parseInt(req.query.offset) || 0;
    const pagination = getLimitOffsetClause(limit, offset);
    const logs   = await db.query(`SELECT al.*,u.name AS user_name FROM activity_logs al LEFT JOIN users u ON al.user_id=u.id ORDER BY al.created_at DESC ${pagination}`);
    return ApiResponse.success(res, { logs });
  } catch (e) { next(e); }
};
