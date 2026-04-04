import pool from '../config/database.js'

export const getAdminAnalyticsSummary = async (req, res) => {
  try {
    const excludedStatuses = ['cancelled', 'returned']

    const [summaryResult, monthlyTrendResult, topDemandResult, lowDemandResult, categoryShareResult] = await Promise.all([
      pool.query(
        `
        SELECT
          COALESCE(SUM(o.total_amount), 0) AS total_revenue,
          COUNT(*) AS total_orders,
          (
            SELECT COALESCE(SUM(oi.quantity * (oi.unit_price - COALESCE(oi.unit_cost_at_purchase, p.purchase_cost, 0))), 0)
            FROM order_items oi
            JOIN orders o2 ON o2.order_id = oi.order_id
            LEFT JOIN products p ON p.product_id = oi.product_id
            WHERE o2.order_status <> ALL($1)
          ) AS total_profit,
          (
            SELECT COALESCE(SUM(oi.quantity), 0)
            FROM order_items oi
            JOIN orders o2 ON o2.order_id = oi.order_id
            WHERE o2.order_status <> ALL($1)
          ) AS total_units_sold_all_time,
          COALESCE(SUM(CASE
            WHEN date_trunc('month', o.created_at) = date_trunc('month', CURRENT_DATE)
            THEN o.total_amount ELSE 0 END), 0) AS revenue_this_month,
          (
            SELECT COALESCE(SUM(oi.quantity * (oi.unit_price - COALESCE(oi.unit_cost_at_purchase, p.purchase_cost, 0))), 0)
            FROM order_items oi
            JOIN orders o2 ON o2.order_id = oi.order_id
            LEFT JOIN products p ON p.product_id = oi.product_id
            WHERE o2.order_status <> ALL($1)
              AND date_trunc('month', o2.created_at) = date_trunc('month', CURRENT_DATE)
          ) AS profit_this_month,
          COUNT(*) FILTER (
            WHERE date_trunc('month', o.created_at) = date_trunc('month', CURRENT_DATE)
          ) AS orders_this_month,
          COUNT(*) FILTER (WHERE o.order_status = 'delivered') AS delivered_orders
        FROM orders o
        WHERE o.order_status <> ALL($1)
        `,
        [excludedStatuses]
      ),
      pool.query(
        `
        WITH months AS (
          SELECT date_trunc('month', CURRENT_DATE) - (interval '1 month' * gs.i) AS month_start
          FROM generate_series(5, 0, -1) AS gs(i)
        )
        SELECT
          to_char(m.month_start, 'Mon YYYY') AS label,
          COALESCE(SUM(o.total_amount), 0) AS revenue,
          COALESCE(SUM(oi_profit.profit_amount), 0) AS profit,
          COALESCE(COUNT(o.order_id), 0) AS orders
        FROM months m
        LEFT JOIN orders o
          ON date_trunc('month', o.created_at) = m.month_start
          AND o.order_status <> ALL($1)
        LEFT JOIN (
          SELECT
            oi.order_id,
            SUM(oi.quantity * (oi.unit_price - COALESCE(oi.unit_cost_at_purchase, p.purchase_cost, 0))) AS profit_amount
          FROM order_items oi
          LEFT JOIN products p ON p.product_id = oi.product_id
          GROUP BY oi.order_id
        ) oi_profit ON oi_profit.order_id = o.order_id
        GROUP BY m.month_start
        ORDER BY m.month_start ASC
        `,
        [excludedStatuses]
      ),
      pool.query(
        `
        SELECT
          p.product_id,
          p.name,
          p.brand,
          p.stock_quantity,
          COALESCE(SUM(CASE
            WHEN o.created_at >= NOW() - interval '30 days' THEN oi.quantity
            ELSE 0 END), 0) AS sold_30d,
          COALESCE(SUM(oi.quantity), 0) AS sold_all_time
        FROM products p
        LEFT JOIN order_items oi ON oi.product_id = p.product_id
        LEFT JOIN orders o
          ON o.order_id = oi.order_id
          AND o.order_status <> ALL($1)
        WHERE p.is_active = true
        GROUP BY p.product_id, p.name, p.brand, p.stock_quantity
        ORDER BY sold_30d DESC, sold_all_time DESC, p.product_id ASC
        LIMIT 6
        `,
        [excludedStatuses]
      ),
      pool.query(
        `
        SELECT
          p.product_id,
          p.name,
          p.brand,
          p.stock_quantity,
          COALESCE(SUM(CASE
            WHEN o.created_at >= NOW() - interval '30 days' THEN oi.quantity
            ELSE 0 END), 0) AS sold_30d,
          COALESCE(SUM(oi.quantity), 0) AS sold_all_time
        FROM products p
        LEFT JOIN order_items oi ON oi.product_id = p.product_id
        LEFT JOIN orders o
          ON o.order_id = oi.order_id
          AND o.order_status <> ALL($1)
        WHERE p.is_active = true
          AND p.stock_quantity > 0
        GROUP BY p.product_id, p.name, p.brand, p.stock_quantity
        ORDER BY sold_30d ASC, sold_all_time ASC, p.stock_quantity DESC, p.product_id ASC
        LIMIT 6
        `,
        [excludedStatuses]
      ),
      pool.query(
        `
        SELECT
          c.category_id,
          c.name,
          COALESCE(SUM(oi.quantity), 0) AS units_sold,
          COALESCE(SUM(oi.total_price), 0) AS revenue
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.category_id
        LEFT JOIN order_items oi ON oi.product_id = p.product_id
        LEFT JOIN orders o
          ON o.order_id = oi.order_id
          AND o.order_status <> ALL($1)
          AND date_trunc('month', o.created_at) = date_trunc('month', CURRENT_DATE)
        GROUP BY c.category_id, c.name
        HAVING COALESCE(SUM(oi.quantity), 0) > 0
        ORDER BY units_sold DESC, revenue DESC
        LIMIT 8
        `,
        [excludedStatuses]
      )
    ])

    const summary = summaryResult.rows[0] || {}
    const totalOrders = parseInt(summary.total_orders || 0, 10)
    const totalRevenue = parseFloat(summary.total_revenue || 0)

    res.json({
      summary: {
        totalRevenue,
        totalProfit: parseFloat(summary.total_profit || 0),
        totalOrders,
        totalUnitsSoldAllTime: parseInt(summary.total_units_sold_all_time || 0, 10),
        revenueThisMonth: parseFloat(summary.revenue_this_month || 0),
        profitThisMonth: parseFloat(summary.profit_this_month || 0),
        ordersThisMonth: parseInt(summary.orders_this_month || 0, 10),
        deliveredOrders: parseInt(summary.delivered_orders || 0, 10),
        averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0
      },
      monthlyTrend: monthlyTrendResult.rows.map(row => ({
        label: row.label,
        revenue: parseFloat(row.revenue || 0),
        profit: parseFloat(row.profit || 0),
        orders: parseInt(row.orders || 0, 10)
      })),
      highDemandProducts: topDemandResult.rows.map(row => ({
        ...row,
        sold_30d: parseInt(row.sold_30d || 0, 10),
        sold_all_time: parseInt(row.sold_all_time || 0, 10),
        stock_quantity: parseInt(row.stock_quantity || 0, 10)
      })),
      lowDemandProducts: lowDemandResult.rows.map(row => ({
        ...row,
        sold_30d: parseInt(row.sold_30d || 0, 10),
        sold_all_time: parseInt(row.sold_all_time || 0, 10),
        stock_quantity: parseInt(row.stock_quantity || 0, 10)
      })),
      monthlyCategoryShare: categoryShareResult.rows.map(row => ({
        ...row,
        units_sold: parseInt(row.units_sold || 0, 10),
        revenue: parseFloat(row.revenue || 0)
      }))
    })
  } catch (error) {
    console.error('Admin analytics error:', error)
    res.status(500).json({ message: 'Error fetching admin analytics', error: error.message })
  }
}

export const getTopSoldProductsTrend = async (req, res) => {
  try {
    const now = new Date()
    const monthParam = Number.parseInt(req.query.month, 10)
    const yearParam = Number.parseInt(req.query.year, 10)

    const month = Number.isFinite(monthParam) && monthParam >= 1 && monthParam <= 12
      ? monthParam
      : now.getMonth() + 1
    const year = Number.isFinite(yearParam) && yearParam >= 2000 && yearParam <= 2100
      ? yearParam
      : now.getFullYear()

    const excludedStatuses = ['cancelled', 'returned']

    const result = await pool.query(
      `SELECT
         p.product_id,
         p.name,
         COALESCE(SUM(CASE WHEN o.order_id IS NOT NULL THEN oi.quantity ELSE 0 END), 0)::int AS sold_quantity
       FROM products p
       LEFT JOIN order_items oi ON oi.product_id = p.product_id
       LEFT JOIN orders o
         ON o.order_id = oi.order_id
         AND o.order_status <> ALL($1)
         AND EXTRACT(MONTH FROM o.created_at) = $2
         AND EXTRACT(YEAR FROM o.created_at) = $3
       WHERE p.is_active = true
       GROUP BY p.product_id, p.name
       HAVING COALESCE(SUM(CASE WHEN o.order_id IS NOT NULL THEN oi.quantity ELSE 0 END), 0) > 0
       ORDER BY sold_quantity DESC, p.name ASC
       LIMIT 10`,
      [excludedStatuses, month, year]
    )

    res.json({
      month,
      year,
      products: result.rows.map((row) => ({
        product_id: row.product_id,
        name: row.name,
        sold_quantity: Number.parseInt(row.sold_quantity || 0, 10)
      }))
    })
  } catch (error) {
    console.error('Admin top sold products trend error:', error)
    res.status(500).json({ message: 'Error fetching top sold products trend', error: error.message })
  }
}

export const getCategoryMonthlySalesTrend = async (req, res) => {
  try {
    const categoryId = Number.parseInt(req.params.categoryId, 10)
    if (!Number.isFinite(categoryId)) {
      return res.status(400).json({ message: 'Invalid category id' })
    }

    const excludedStatuses = ['cancelled', 'returned']

    const [categoryResult, trendResult] = await Promise.all([
      pool.query(
        `SELECT category_id, name
         FROM categories
         WHERE category_id = $1
         LIMIT 1`,
        [categoryId]
      ),
      pool.query(
        `WITH months AS (
           SELECT date_trunc('month', CURRENT_DATE) - (interval '1 month' * gs.i) AS month_start
           FROM generate_series(11, 0, -1) AS gs(i)
         )
         SELECT
           to_char(m.month_start, 'Mon YYYY') AS label,
           COALESCE(SUM(coi.quantity), 0)::int AS units_sold,
           COALESCE(SUM(coi.total_price), 0) AS revenue
         FROM months m
         LEFT JOIN orders o
           ON date_trunc('month', o.created_at) = m.month_start
           AND o.order_status <> ALL($1)
         LEFT JOIN (
           SELECT oi.order_id, oi.quantity, oi.total_price
           FROM order_items oi
           JOIN products p ON p.product_id = oi.product_id
           WHERE p.category_id = $2
         ) coi ON coi.order_id = o.order_id
         GROUP BY m.month_start
         ORDER BY m.month_start ASC`,
        [excludedStatuses, categoryId]
      )
    ])

    if (categoryResult.rows.length === 0) {
      return res.status(404).json({ message: 'Category not found' })
    }

    res.json({
      category: categoryResult.rows[0],
      monthlyTrend: trendResult.rows.map((row) => ({
        label: row.label,
        units_sold: Number.parseInt(row.units_sold || 0, 10),
        revenue: Number.parseFloat(row.revenue || 0)
      }))
    })
  } catch (error) {
    console.error('Admin category monthly trend error:', error)
    res.status(500).json({ message: 'Error fetching category monthly trend', error: error.message })
  }
}

export const getMonthlyProfitTrend = async (req, res) => {
  try {
    const now = new Date()
    const monthParam = Number.parseInt(req.query.month, 10)
    const yearParam = Number.parseInt(req.query.year, 10)

    const month = Number.isFinite(monthParam) && monthParam >= 1 && monthParam <= 12
      ? monthParam
      : now.getMonth() + 1
    const year = Number.isFinite(yearParam) && yearParam >= 2000 && yearParam <= 2100
      ? yearParam
      : now.getFullYear()

    const excludedStatuses = ['cancelled', 'returned']

    const result = await pool.query(
      `WITH day_series AS (
         SELECT generate_series(
           make_date($2, $1, 1),
           (make_date($2, $1, 1) + interval '1 month - 1 day')::date,
           interval '1 day'
         )::date AS day_date
       ),
       order_profit AS (
         SELECT
           o.order_id,
           o.created_at::date AS order_day,
           o.total_amount,
           SUM(oi.quantity * (oi.unit_price - COALESCE(oi.unit_cost_at_purchase, p.purchase_cost, 0))) AS profit_amount
         FROM orders o
         JOIN order_items oi ON oi.order_id = o.order_id
         LEFT JOIN products p ON p.product_id = oi.product_id
         WHERE o.order_status <> ALL($3)
           AND EXTRACT(MONTH FROM o.created_at) = $1
           AND EXTRACT(YEAR FROM o.created_at) = $2
         GROUP BY o.order_id, o.created_at::date, o.total_amount
       )
       SELECT
         ds.day_date,
         EXTRACT(DAY FROM ds.day_date)::int AS day_of_month,
         to_char(ds.day_date, 'DD Mon') AS day_label,
         COALESCE(SUM(op.profit_amount), 0) AS profit,
         COALESCE(SUM(op.total_amount), 0) AS revenue,
         COUNT(op.order_id) AS orders
       FROM day_series ds
       LEFT JOIN order_profit op ON op.order_day = ds.day_date
       GROUP BY ds.day_date
       ORDER BY ds.day_date ASC`,
      [month, year, excludedStatuses]
    )

    const days = result.rows.map((row) => ({
      day: Number.parseInt(row.day_of_month || 0, 10),
      label: String(row.day_label || '').trim(),
      profit: Number.parseFloat(row.profit || 0),
      revenue: Number.parseFloat(row.revenue || 0),
      orders: Number.parseInt(row.orders || 0, 10)
    }))

    res.json({
      month,
      year,
      totalProfit: days.reduce((sum, point) => sum + point.profit, 0),
      totalRevenue: days.reduce((sum, point) => sum + point.revenue, 0),
      totalOrders: days.reduce((sum, point) => sum + point.orders, 0),
      days
    })
  } catch (error) {
    console.error('Admin monthly profit trend error:', error)
    res.status(500).json({ message: 'Error fetching monthly profit trend', error: error.message })
  }
}

export const getProfitProductsByDay = async (req, res) => {
  try {
    const now = new Date()
    const monthParam = Number.parseInt(req.query.month, 10)
    const yearParam = Number.parseInt(req.query.year, 10)
    const dayParam = Number.parseInt(req.query.day, 10)

    const month = Number.isFinite(monthParam) && monthParam >= 1 && monthParam <= 12
      ? monthParam
      : now.getMonth() + 1
    const year = Number.isFinite(yearParam) && yearParam >= 2000 && yearParam <= 2100
      ? yearParam
      : now.getFullYear()
    const day = Number.isFinite(dayParam) && dayParam >= 1 && dayParam <= 31
      ? dayParam
      : now.getDate()

    const excludedStatuses = ['cancelled', 'returned']

    const result = await pool.query(
      `SELECT
         p.product_id,
         p.name,
         COALESCE(SUM(oi.quantity), 0)::int AS quantity_sold,
         COALESCE(SUM(oi.total_price), 0) AS revenue,
         COALESCE(SUM(oi.quantity * COALESCE(oi.unit_cost_at_purchase, p.purchase_cost, 0)), 0) AS cost,
         COALESCE(SUM(oi.quantity * (oi.unit_price - COALESCE(oi.unit_cost_at_purchase, p.purchase_cost, 0))), 0) AS profit
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.order_id
       LEFT JOIN products p ON p.product_id = oi.product_id
       WHERE o.order_status <> ALL($1)
         AND EXTRACT(YEAR FROM o.created_at) = $2
         AND EXTRACT(MONTH FROM o.created_at) = $3
         AND EXTRACT(DAY FROM o.created_at) = $4
       GROUP BY p.product_id, p.name
       HAVING COALESCE(SUM(oi.quantity), 0) > 0
       ORDER BY profit DESC, revenue DESC, p.name ASC`,
      [excludedStatuses, year, month, day]
    )

    const products = result.rows.map((row) => {
      const revenue = Number.parseFloat(row.revenue || 0)
      const profit = Number.parseFloat(row.profit || 0)
      return {
        product_id: row.product_id,
        name: row.name,
        quantity_sold: Number.parseInt(row.quantity_sold || 0, 10),
        revenue,
        cost: Number.parseFloat(row.cost || 0),
        profit,
        margin_pct: revenue > 0 ? Number.parseFloat(((profit / revenue) * 100).toFixed(2)) : 0
      }
    })

    res.json({
      day,
      month,
      year,
      totalProfit: products.reduce((sum, p) => sum + p.profit, 0),
      totalRevenue: products.reduce((sum, p) => sum + p.revenue, 0),
      totalCost: products.reduce((sum, p) => sum + p.cost, 0),
      products
    })
  } catch (error) {
    console.error('Admin profit products by day error:', error)
    res.status(500).json({ message: 'Error fetching product profit by day', error: error.message })
  }
}
