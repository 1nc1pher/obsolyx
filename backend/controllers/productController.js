import pool from '../config/database.js'

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/products — Advanced product listing with filtering, search, pagination
//
// Query params:
//   category      - category_id (integer)
//   brand         - brand name(s), comma-separated: "AMD,Intel"
//   minPrice      - minimum final (discounted) price
//   maxPrice      - maximum final (discounted) price
//   search        - full-text search via ts_vector or ILIKE fallback
//   specs         - JSONB spec filter, e.g. {"cores":8,"type":"DDR5"}
//   in_stock      - "true" to show only stock_quantity > 0
//   on_sale       - "true" to show only discount_percentage > 0
//   rating_min    - minimum average rating (1-5)
//   sort          - price_asc | price_desc | rating | newest | name_asc | best_selling | most_reviewed
//   page          - page number (1-based, default 1)
//   limit         - items per page (default 20, max 100)
//
// Response: { products: [...], pagination: { page, limit, total, totalPages } }
// ═══════════════════════════════════════════════════════════════════════════════
export const getAllProducts = async (req, res) => {
  try {
    const {
      category, brand, minPrice, maxPrice, search, specs,
      in_stock, on_sale, rating_min,
      sort, page = 1, limit = 20
    } = req.query

    // Sanitize pagination — allow higher limit for admin
    const maxLimit  = req.query.include_inactive === 'true' ? 500 : 100
    const safePage  = Math.max(1, parseInt(page) || 1)
    const safeLimit = Math.min(maxLimit, Math.max(1, parseInt(limit) || 20))
    const offset    = (safePage - 1) * safeLimit

    // ── Build WHERE clauses ──────────────────────────────────────────────
    const conditions = []
    const params     = []

    // Admin can request inactive products; default: only active
    const includeInactive = req.query.include_inactive === 'true'
    if (!includeInactive) {
      conditions.push('p.is_active = true')
    }

    // Category filter
    if (category) {
      params.push(parseInt(category))
      conditions.push(`p.category_id = $${params.length}`)
    }

    // Brand filter — supports comma-separated list: "AMD,Intel,Corsair"
    if (brand) {
      const brands = brand.split(',').map(b => b.trim()).filter(Boolean)
      if (brands.length === 1) {
        params.push(brands[0])
        conditions.push(`p.brand ILIKE $${params.length}`)
      } else if (brands.length > 1) {
        const placeholders = brands.map(b => {
          params.push(b)
          return `$${params.length}`
        })
        conditions.push(`p.brand ILIKE ANY(ARRAY[${placeholders.join(',')}])`)
      }
    }

    // Price range — uses inline CASE for discounted price
    if (minPrice) {
      params.push(parseFloat(minPrice))
      conditions.push(`ROUND(CASE WHEN COALESCE(p.discount_percentage, 0) > 0 THEN p.base_price * (1 - p.discount_percentage / 100) ELSE p.base_price END, 2) >= $${params.length}`)
    }
    if (maxPrice) {
      params.push(parseFloat(maxPrice))
      conditions.push(`ROUND(CASE WHEN COALESCE(p.discount_percentage, 0) > 0 THEN p.base_price * (1 - p.discount_percentage / 100) ELSE p.base_price END, 2) <= $${params.length}`)
    }

    // Full-text search — uses to_tsvector / plainto_tsquery for ranked search,
    // with ILIKE fallback on brand for partial match
    let searchRankExpr = null
    if (search) {
      params.push(search)
      const tsParam = `$${params.length}`
      // ts_vector on name + description, plus ILIKE on brand for partial matches
      params.push(`%${search}%`)
      const ilikeParam = `$${params.length}`
      conditions.push(`(
        to_tsvector('english', COALESCE(p.name,'') || ' ' || COALESCE(p.description,'') || ' ' || COALESCE(p.brand,''))
        @@ plainto_tsquery('english', ${tsParam})
        OR p.brand ILIKE ${ilikeParam}
        OR p.name ILIKE ${ilikeParam}
      )`)
      searchRankExpr = `ts_rank(
        to_tsvector('english', COALESCE(p.name,'') || ' ' || COALESCE(p.description,'') || ' ' || COALESCE(p.brand,'')),
        plainto_tsquery('english', ${tsParam})
      )`
    }

    // JSONB specification filter — e.g. specs={"cores":8,"type":"DDR5"}
    // Uses the @> containment operator for exact value match,
    // and custom checks for numeric comparisons
    if (specs) {
      try {
        const specObj = typeof specs === 'string' ? JSON.parse(specs) : specs
        for (const [key, value] of Object.entries(specObj)) {
          // Build a JSONB containment: specifications @> '{"cores": 8}'
          const fragment = JSON.stringify({ [key]: value })
          params.push(fragment)
          conditions.push(`p.specifications @> $${params.length}::jsonb`)
        }
      } catch {
        return res.status(400).json({ message: 'Invalid specs parameter — must be valid JSON' })
      }
    }

    // In-stock filter
    if (in_stock === 'true') {
      conditions.push('p.stock_quantity > 0')
    }

    // On-sale filter
    if (on_sale === 'true') {
      conditions.push('p.discount_percentage > 0')
    }

    // Rating filter — uses HAVING-like filtering via subquery
    if (rating_min) {
      params.push(parseFloat(rating_min))
      conditions.push(`COALESCE((
        SELECT AVG(rv.rating) FROM reviews rv WHERE rv.product_id = p.product_id
      ), 0) >= $${params.length}`)
    }

    const whereClause = conditions.length > 0 ? conditions.join(' AND ') : 'TRUE'

    // ── Build ORDER BY ───────────────────────────────────────────────────
    let orderBy
    switch (sort) {
      case 'price_asc':
        orderBy = 'final_price ASC'
        break
      case 'price_desc':
        orderBy = 'final_price DESC'
        break
      case 'rating':
        orderBy = 'avg_rating DESC NULLS LAST, review_count DESC'
        break
      case 'newest':
        orderBy = 'p.created_at DESC'
        break
      case 'name_asc':
        orderBy = 'p.name ASC'
        break
      case 'best_selling':
        orderBy = 'total_sold DESC, avg_rating DESC NULLS LAST'
        break
      case 'most_reviewed':
        orderBy = 'review_count DESC, avg_rating DESC NULLS LAST'
        break
      case 'relevance':
        orderBy = searchRankExpr
          ? `${searchRankExpr} DESC, avg_rating DESC NULLS LAST`
          : 'p.created_at DESC'
        break
      default:
        // If searching, default to relevance; otherwise newest
        orderBy = searchRankExpr
          ? `${searchRankExpr} DESC, p.created_at DESC`
          : 'p.created_at DESC'
    }

    // ── Main query with COUNT(*) OVER() window function for total ────────
    const query = `
      SELECT 
        p.product_id,
        p.name,
        p.description,
        p.base_price,
        p.purchase_cost,
        p.discount_percentage,
        p.stock_quantity,
        p.category_id,
        p.brand,
        p.model,
        p.specifications,
        p.is_active,
        p.created_at,
        c.name AS category_name,
        -- Inline discounted price calculation
        ROUND(CASE
          WHEN COALESCE(p.discount_percentage, 0) > 0
          THEN p.base_price * (1 - p.discount_percentage / 100)
          ELSE p.base_price
        END, 2) AS final_price,
        -- Inline stock status
        CASE
          WHEN p.stock_quantity = 0 THEN 'out_of_stock'
          WHEN p.stock_quantity < 5 THEN 'low_stock'
          WHEN p.stock_quantity < 20 THEN 'in_stock'
          ELSE 'in_stock'
        END AS stock_status,
        -- CASE: availability tier
        CASE 
          WHEN p.stock_quantity = 0 THEN 'unavailable'
          WHEN p.stock_quantity < 10 THEN 'limited'
          WHEN p.stock_quantity < 50 THEN 'available'
          ELSE 'in_stock'
        END AS availability,
        -- CASE: deal classification
        CASE 
          WHEN p.discount_percentage >= 30 THEN 'Hot Deal'
          WHEN p.discount_percentage >= 15 THEN 'Great Deal'
          WHEN p.discount_percentage > 0 THEN 'On Sale'
          ELSE 'Regular Price'
        END AS deal_type,
        -- Review aggregation subquery
        COALESCE(r.avg_rating, 0) AS avg_rating,
        COALESCE(r.review_count, 0) AS review_count,
        -- Primary image subquery
        (
          SELECT image_url FROM product_images 
          WHERE product_id = p.product_id 
          ORDER BY is_primary DESC NULLS LAST, image_id LIMIT 1
        ) AS image_url,
        -- Total sales subquery
        COALESCE((
          SELECT SUM(oi.quantity)
          FROM order_items oi
          JOIN orders o ON oi.order_id = o.order_id
          WHERE oi.product_id = p.product_id
            AND o.order_status NOT IN ('cancelled', 'returned')
        ), 0) AS total_sold,
        -- Window function: total matching rows (for pagination)
        COUNT(*) OVER() AS total_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN (
        SELECT product_id, 
               AVG(rating)::numeric(2,1) AS avg_rating, 
               COUNT(*) AS review_count
        FROM reviews GROUP BY product_id
      ) r ON p.product_id = r.product_id
      WHERE ${whereClause}
      ORDER BY ${orderBy}
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `

    params.push(safeLimit, offset)
    const result = await pool.query(query, params)

    // Extract total from window function (0 if no rows)
    const total      = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0
    const totalPages = Math.ceil(total / safeLimit)

    // Strip total_count from each row
    const products = result.rows.map(({ total_count, ...product }) => product)

    res.json({
      products,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages
      }
    })
  } catch (error) {
    console.error('Error fetching products:', error)
    res.status(500).json({ message: 'Error fetching products', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/products/filters — Dynamic facets for the filter sidebar
//
// Optional query param:
//   category - category_id to scope spec facets to a single category
//
// Response:
// {
//   brands: [{ name, count }],
//   priceRange: { min, max },
//   categories: [{ category_id, name, count }],
//   specs: { key: [distinct_values] },
//   ratingDistribution: { "5": count, "4": count, ... },
//   stockCounts: { in_stock, out_of_stock }
// }
// ═══════════════════════════════════════════════════════════════════════════════
export const getProductFilters = async (req, res) => {
  try {
    const { category } = req.query
    const catCondition = category ? 'AND p.category_id = $1' : ''
    const catParams    = category ? [parseInt(category)] : []

    // Run all facet queries in parallel
    const [brandsResult, priceResult, categoriesResult, specsResult, ratingsResult, stockResult] = await Promise.all([
      // Brands with counts
      pool.query(`
        SELECT p.brand AS name, COUNT(*) AS count
        FROM products p
        WHERE p.is_active = true AND p.brand IS NOT NULL ${catCondition}
        GROUP BY p.brand
        ORDER BY count DESC, p.brand ASC
      `, catParams),

      // Price range (discounted prices)
      pool.query(`
        SELECT 
          MIN(ROUND(CASE WHEN COALESCE(p.discount_percentage, 0) > 0 THEN p.base_price * (1 - p.discount_percentage / 100) ELSE p.base_price END, 2)) AS min,
          MAX(ROUND(CASE WHEN COALESCE(p.discount_percentage, 0) > 0 THEN p.base_price * (1 - p.discount_percentage / 100) ELSE p.base_price END, 2)) AS max
        FROM products p
        WHERE p.is_active = true ${catCondition}
      `, catParams),

      // Categories with product counts
      pool.query(`
        SELECT c.category_id, c.name, COUNT(p.product_id) AS count
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.category_id AND p.is_active = true
        GROUP BY c.category_id, c.name
        HAVING COUNT(p.product_id) > 0
        ORDER BY c.name
      `),

      // Dynamic JSONB spec keys + distinct values (scoped by category if provided)
      // Uses jsonb_each_text to extract all key-value pairs, then aggregates distinct values
      pool.query(`
        SELECT 
          spec.key,
          ARRAY_AGG(DISTINCT spec.value ORDER BY spec.value) AS values
        FROM products p,
             jsonb_each_text(p.specifications) AS spec(key, value)
        WHERE p.is_active = true AND p.specifications IS NOT NULL ${catCondition}
        GROUP BY spec.key
        ORDER BY spec.key
      `, catParams),

      // Rating distribution
      pool.query(`
        SELECT 
          rv.rating,
          COUNT(DISTINCT p.product_id) AS count
        FROM reviews rv
        JOIN products p ON p.product_id = rv.product_id AND p.is_active = true
        ${category ? 'WHERE p.category_id = $1' : ''}
        GROUP BY rv.rating
        ORDER BY rv.rating DESC
      `, catParams),

      // Stock counts
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE p.stock_quantity > 0)  AS in_stock,
          COUNT(*) FILTER (WHERE p.stock_quantity = 0)  AS out_of_stock
        FROM products p
        WHERE p.is_active = true ${catCondition}
      `, catParams)
    ])

    // Format specs as { key: [values] } object
    const specs = {}
    specsResult.rows.forEach(row => {
      specs[row.key] = row.values
    })

    // Format rating distribution as { "5": count, "4": count, ... }
    const ratingDistribution = {}
    ratingsResult.rows.forEach(row => {
      ratingDistribution[row.rating] = parseInt(row.count)
    })

    res.json({
      brands: brandsResult.rows.map(r => ({ brand: r.name, count: parseInt(r.count) })),
      priceRange: {
        min: parseFloat(priceResult.rows[0]?.min || 0),
        max: parseFloat(priceResult.rows[0]?.max || 0)
      },
      categories: categoriesResult.rows.map(r => ({
        category_id: r.category_id,
        name: r.name,
        product_count: parseInt(r.count)
      })),
      specs,
      ratingDistribution,
      stockCounts: {
        in_stock: parseInt(stockResult.rows[0]?.in_stock || 0),
        out_of_stock: parseInt(stockResult.rows[0]?.out_of_stock || 0)
      }
    })
  } catch (error) {
    console.error('Error fetching product filters:', error)
    res.status(500).json({ message: 'Error fetching filter options', error: error.message })
  }
}

// Get product by ID with advanced SQL (CASE, subqueries, JOINs, PL/SQL functions)
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params
    
    // Advanced SQL: Multiple subqueries, CASE statements, aggregates
    // Uses inline expressions instead of PL/SQL functions for portability
    const result = await pool.query(`
      SELECT 
        p.*,
        c.name as category_name,
        -- Inline discounted price calculation
        ROUND(CASE
          WHEN COALESCE(p.discount_percentage, 0) > 0
          THEN p.base_price * (1 - p.discount_percentage / 100)
          ELSE p.base_price
        END, 2) as final_price,
        -- Inline stock status
        CASE
          WHEN p.stock_quantity = 0 THEN 'out_of_stock'
          WHEN p.stock_quantity < 5 THEN 'low_stock'
          WHEN p.stock_quantity < 20 THEN 'in_stock'
          ELSE 'in_stock'
        END as stock_status,
        -- CASE statement for product condition/status
        CASE 
          WHEN p.stock_quantity = 0 THEN 'Out of Stock'
          WHEN p.stock_quantity < 10 THEN 'Limited Stock - Order Soon'
          WHEN p.discount_percentage > 20 THEN 'Great Deal Available'
          WHEN p.created_at > CURRENT_DATE - INTERVAL '30 days' THEN 'New Arrival'
          ELSE 'In Stock'
        END as product_status_message,
        -- CASE statement for savings calculation
        CASE 
          WHEN p.discount_percentage > 0 THEN 
            ROUND(p.base_price * p.discount_percentage / 100, 2)
          ELSE 0
        END as savings_amount,
        -- Subquery to get all images as JSON array
        (
          SELECT json_agg(json_build_object(
            'image_id', pi.image_id,
            'image_url', pi.image_url,
            'is_primary', pi.is_primary
          ) ORDER BY pi.is_primary DESC NULLS LAST, pi.image_id)
          FROM product_images pi
          WHERE pi.product_id = p.product_id
        ) as images,
        -- Subquery to get primary image
        (
          SELECT image_url 
          FROM product_images 
          WHERE product_id = p.product_id 
          ORDER BY is_primary DESC NULLS LAST, image_id 
          LIMIT 1
        ) as image_url,
        -- Subquery for review statistics
        (
          SELECT json_build_object(
            'avg_rating', COALESCE(AVG(rating)::numeric(2,1), 0),
            'review_count', COUNT(*),
            'five_star', COUNT(*) FILTER (WHERE rating = 5),
            'four_star', COUNT(*) FILTER (WHERE rating = 4),
            'three_star', COUNT(*) FILTER (WHERE rating = 3),
            'two_star', COUNT(*) FILTER (WHERE rating = 2),
            'one_star', COUNT(*) FILTER (WHERE rating = 1)
          )
          FROM reviews
          WHERE product_id = p.product_id
        ) as review_stats,
        -- Subquery for total sales count
        (
          SELECT COALESCE(SUM(oi.quantity), 0)
          FROM order_items oi
          JOIN orders o ON oi.order_id = o.order_id
          WHERE oi.product_id = p.product_id
            AND o.order_status NOT IN ('cancelled', 'returned')
        ) as total_sold,
        -- CASE statement for shipping estimate
        CASE 
          WHEN p.stock_quantity > 0 THEN '2-3 business days'
          ELSE 'Out of stock'
        END as shipping_estimate
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      WHERE p.product_id = $1
    `, [id])
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error fetching product', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST /api/products — Create a new product with JSONB specifications
//
// Body: { name, description, brand, model, base_price, discount_percentage,
//         category_id, stock_quantity, image_url, specifications }
// specifications is a JSONB object e.g. { "cores": 8, "socket": "AM5" }
//
// SQL showcase: Transaction, INSERT…RETURNING, JSONB column, subqueries,
//               CTE for returning enriched data
// ═══════════════════════════════════════════════════════════════════════════════
export const createProduct = async (req, res) => {
  try {
    const {
      name, description, brand, model, base_price, purchase_cost, discount_percentage,
      category_id, stock_quantity, image_url, image_urls, specifications
    } = req.body

    if (!name || !base_price) {
      return res.status(400).json({ message: 'Product name and price are required' })
    }

    // Validate specifications is a valid object if provided
    let specsJson = null
    if (specifications && typeof specifications === 'object' && Object.keys(specifications).length > 0) {
      specsJson = JSON.stringify(specifications)
    } else if (typeof specifications === 'string') {
      try {
        const parsed = JSON.parse(specifications)
        specsJson = Object.keys(parsed).length > 0 ? specifications : null
      } catch { specsJson = null }
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      // INSERT product with specifications JSONB and RETURNING
      const productResult = await client.query(
        `INSERT INTO products
           (name, description, brand, model, base_price, purchase_cost, discount_percentage,
            category_id, stock_quantity, specifications, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, true)
         RETURNING *`,
        [
          name, description || null, brand || null, model || null,
          base_price, purchase_cost ?? 0, discount_percentage || 0, category_id || null,
          stock_quantity || 0, specsJson
        ]
      )
      const product = productResult.rows[0]

      // Insert product images — supports single image_url or array of image_urls
      const allImageUrls = []
      if (image_urls && Array.isArray(image_urls)) {
        allImageUrls.push(...image_urls)
      }
      if (image_url && !allImageUrls.includes(image_url)) {
        allImageUrls.unshift(image_url) // put single image_url first (primary)
      }
      for (let i = 0; i < allImageUrls.length; i++) {
        await client.query(
          `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
           VALUES ($1, $2, $3, $4)`,
          [product.product_id, allImageUrls[i], i === 0, i]
        )
      }

      // Return enriched product using CTE (category name, inline calculations)
      const enriched = await client.query(`
        WITH created AS (
          SELECT * FROM products WHERE product_id = $1
        )
        SELECT
          cr.*,
          c.name AS category_name,
          ROUND(CASE
            WHEN COALESCE(cr.discount_percentage, 0) > 0
            THEN cr.base_price * (1 - cr.discount_percentage / 100)
            ELSE cr.base_price
          END, 2) AS final_price,
          CASE
            WHEN cr.stock_quantity = 0 THEN 'out_of_stock'
            WHEN cr.stock_quantity < 5 THEN 'low_stock'
            ELSE 'in_stock'
          END AS stock_status,
          CASE
            WHEN cr.specifications IS NOT NULL THEN (SELECT COUNT(*) FROM jsonb_object_keys(cr.specifications))
            ELSE 0
          END AS spec_count,
          (SELECT image_url FROM product_images WHERE product_id = cr.product_id
           ORDER BY is_primary DESC NULLS LAST, image_id LIMIT 1) AS image_url
        FROM created cr
        LEFT JOIN categories c ON cr.category_id = c.category_id
      `, [product.product_id])

      await client.query('COMMIT')
      res.status(201).json(enriched.rows[0] || product)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Error creating product:', error)
    res.status(500).json({ message: 'Error creating product', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PUT /api/products/:id — Update a product, including JSONB specifications
//
// Supports full replacement or partial merge of specifications via JSONB || operator.
// SQL showcase: Transaction, UPDATE…RETURNING, JSONB ||,
//               COALESCE for optional fields, CTE for enriched response
// ═══════════════════════════════════════════════════════════════════════════════
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params
    const {
      name, description, brand, model, base_price, purchase_cost, discount_percentage,
      category_id, stock_quantity, image_url, image_urls, specifications, is_active
    } = req.body

    // Validate specs if provided
    let specsJson = undefined // undefined = don't touch
    if (specifications !== undefined) {
      if (specifications === null || (typeof specifications === 'object' && Object.keys(specifications).length === 0)) {
        specsJson = null
      } else if (typeof specifications === 'object') {
        specsJson = JSON.stringify(specifications)
      } else if (typeof specifications === 'string') {
        try { JSON.parse(specifications); specsJson = specifications } catch { /* ignore */ }
      }
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      // Check product exists
      const existing = await client.query(
        `SELECT product_id, specifications FROM products WHERE product_id = $1`, [id]
      )
      if (existing.rows.length === 0) {
        await client.query('ROLLBACK')
        client.release()
        return res.status(404).json({ message: 'Product not found' })
      }

      // Build dynamic UPDATE — only set fields that were provided
      // Uses COALESCE pattern: SET col = COALESCE($param, col) for optional fields
      const updateResult = await client.query(`
        UPDATE products
        SET
          name                = COALESCE($1, name),
          description         = COALESCE($2, description),
          brand               = COALESCE($3, brand),
          model               = COALESCE($4, model),
          base_price          = COALESCE($5, base_price),
          purchase_cost       = COALESCE($6, purchase_cost),
          discount_percentage = COALESCE($7, discount_percentage),
          category_id         = COALESCE($8, category_id),
          stock_quantity      = COALESCE($9, stock_quantity),
          specifications      = CASE
                                  WHEN $10::text IS NULL AND $11::boolean = true THEN NULL
                                  WHEN $10::text IS NOT NULL THEN $10::jsonb
                                  ELSE specifications
                                END,
          is_active           = COALESCE($12, is_active),
          updated_at          = CURRENT_TIMESTAMP
        WHERE product_id = $13
        RETURNING *
      `, [
        name ?? null, description ?? null, brand ?? null, model ?? null,
        base_price ?? null, purchase_cost ?? null, discount_percentage ?? null, category_id ?? null,
        stock_quantity ?? null,
        specsJson === undefined ? null : specsJson,  // $10 — new specs JSON or null
        specsJson !== undefined,                     // $11 — flag: was specs explicitly set?
        is_active ?? null,                           // $12
        id
      ])

      const product = updateResult.rows[0]

      // Update product images if provided
      if (image_urls && Array.isArray(image_urls) && image_urls.length > 0) {
        // Replace all images: delete existing, insert new
        await client.query(`DELETE FROM product_images WHERE product_id = $1`, [id])
        for (let i = 0; i < image_urls.length; i++) {
          await client.query(
            `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
             VALUES ($1, $2, $3, $4)`,
            [id, image_urls[i], i === 0, i]
          )
        }
      } else if (image_url !== undefined) {
        // Single image update (legacy behavior): upsert primary image
        const existingImage = await client.query(
          `SELECT image_id FROM product_images WHERE product_id = $1 AND is_primary = true LIMIT 1`,
          [id]
        )
        if (existingImage.rows.length > 0) {
          await client.query(
            `UPDATE product_images SET image_url = $1 WHERE image_id = $2`,
            [image_url, existingImage.rows[0].image_id]
          )
        } else if (image_url) {
          await client.query(
            `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
             VALUES ($1, $2, true, 0)`,
            [id, image_url]
          )
        }
      }

      // Return enriched product via JOIN
      const enriched = await client.query(`
        SELECT p.*, c.name AS category_name,
               ROUND(CASE
                 WHEN COALESCE(p.discount_percentage, 0) > 0
                 THEN p.base_price * (1 - p.discount_percentage / 100)
                 ELSE p.base_price
               END, 2) AS final_price,
               CASE
                 WHEN p.stock_quantity = 0 THEN 'out_of_stock'
                 WHEN p.stock_quantity < 5 THEN 'low_stock'
                 ELSE 'in_stock'
               END AS stock_status,
               (SELECT image_url FROM product_images WHERE product_id = p.product_id
                ORDER BY is_primary DESC NULLS LAST, image_id LIMIT 1) AS image_url
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.category_id
        WHERE p.product_id = $1
      `, [id])

      await client.query('COMMIT')
      res.json(enriched.rows[0] || product)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Error updating product:', error)
    res.status(500).json({ message: 'Error updating product', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// DELETE /api/products/:id — Soft-delete or hard-delete a product
//
// Query params:
//   hard=true — permanently removes product and cascades to images, cart_items
//
// Default: soft-delete (SET is_active = false) preserving order history.
// SQL showcase: Transaction, conditional DELETE vs UPDATE, CASCADE awareness,
//               subquery to check existing order references before hard delete
// ═══════════════════════════════════════════════════════════════════════════════
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params
    const hardDelete = req.query.hard === 'true'

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      // Check product exists
      const existing = await client.query(
        `SELECT product_id, name, is_active FROM products WHERE product_id = $1`, [id]
      )
      if (existing.rows.length === 0) {
        await client.query('ROLLBACK')
        client.release()
        return res.status(404).json({ message: 'Product not found' })
      }

      const productName = existing.rows[0].name

      if (hardDelete) {
        // Check if product has order history (prevent data loss)
        const orderCheck = await client.query(
          `SELECT COUNT(*) AS order_count
           FROM order_items oi
           JOIN orders o ON oi.order_id = o.order_id
           WHERE oi.product_id = $1
             AND o.order_status NOT IN ('cancelled')`,
          [id]
        )
        const orderCount = parseInt(orderCheck.rows[0].order_count)

        if (orderCount > 0) {
          await client.query('ROLLBACK')
          client.release()
          return res.status(409).json({
            message: `Cannot hard-delete "${productName}" — referenced by ${orderCount} active order(s). Use soft-delete instead.`,
            order_count: orderCount
          })
        }

        // Clean up: remove from carts, then images (CASCADE handles images but be explicit)
        await client.query(`DELETE FROM cart_items WHERE product_id = $1`, [id])
        await client.query(`DELETE FROM wishlist_items WHERE product_id = $1`, [id])
        await client.query(`DELETE FROM reviews WHERE product_id = $1`, [id])
        await client.query(`DELETE FROM product_images WHERE product_id = $1`, [id])

        // Hard delete the product
        await client.query(`DELETE FROM products WHERE product_id = $1`, [id])

        await client.query('COMMIT')
        res.json({ message: `Product "${productName}" permanently deleted`, mode: 'hard' })
      } else {
        // Soft delete — preserve product for order history
        await client.query(
          `UPDATE products
           SET is_active = false, updated_at = CURRENT_TIMESTAMP
           WHERE product_id = $1`,
          [id]
        )
        // Also remove from active carts
        await client.query(`DELETE FROM cart_items WHERE product_id = $1`, [id])

        await client.query('COMMIT')
        res.json({ message: `Product "${productName}" deactivated`, mode: 'soft' })
      }
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Error deleting product:', error)
    res.status(500).json({ message: 'Error deleting product', error: error.message })
  }
}

export const getFeaturedProducts = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, c.name as category_name,
             COALESCE(p.stock_quantity, 0) as stock_quantity,
             COALESCE(r.avg_rating, 0) as avg_rating,
             COALESCE(r.review_count, 0) as review_count,
             (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = true LIMIT 1) as image_url
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN (
        SELECT product_id, AVG(rating)::numeric(2,1) as avg_rating, COUNT(*) as review_count
        FROM reviews GROUP BY product_id
      ) r ON p.product_id = r.product_id
      WHERE p.is_active = true
      ORDER BY r.avg_rating DESC NULLS LAST, p.created_at DESC
      LIMIT 12
    `)
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching featured products', error: error.message })
  }
}

export const getProductsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params
    const { limit = 20 } = req.query
    
    const result = await pool.query(`
      SELECT p.*, c.name as category_name,
             COALESCE(p.stock_quantity, 0) as stock_quantity,
             COALESCE(r.avg_rating, 0) as avg_rating,
             COALESCE(r.review_count, 0) as review_count,
             (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = true LIMIT 1) as image_url
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN (
        SELECT product_id, AVG(rating)::numeric(2,1) as avg_rating, COUNT(*) as review_count
        FROM reviews GROUP BY product_id
      ) r ON p.product_id = r.product_id
      WHERE p.category_id = $1 AND p.is_active = true
      ORDER BY p.created_at DESC
      LIMIT $2
    `, [categoryId, limit])
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching products', error: error.message })
  }
}

export const searchProducts = async (req, res) => {
  try {
    const { q } = req.query
    
    if (!q) {
      return res.json([])
    }
    
    // Full-text search with ts_rank for relevance scoring, ILIKE fallback for partial matches
    const result = await pool.query(`
      SELECT 
        p.product_id, p.name, p.brand, p.model,
        p.base_price,
        ROUND(CASE
          WHEN COALESCE(p.discount_percentage, 0) > 0
          THEN p.base_price * (1 - p.discount_percentage / 100)
          ELSE p.base_price
        END, 2) AS final_price,
        c.name AS category_name,
        (SELECT image_url FROM product_images WHERE product_id = p.product_id 
         ORDER BY is_primary DESC NULLS LAST, image_id LIMIT 1) AS image_url,
        ts_rank(
          to_tsvector('english', COALESCE(p.name,'') || ' ' || COALESCE(p.description,'') || ' ' || COALESCE(p.brand,'')),
          plainto_tsquery('english', $1)
        ) AS rank
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      WHERE p.is_active = true
        AND (
          to_tsvector('english', COALESCE(p.name,'') || ' ' || COALESCE(p.description,'') || ' ' || COALESCE(p.brand,''))
          @@ plainto_tsquery('english', $1)
          OR p.name ILIKE $2
          OR p.brand ILIKE $2
        )
      ORDER BY rank DESC, p.name ASC
      LIMIT 10
    `, [q, `%${q}%`])
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error searching products', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/products/spec-templates — Category-aware specification templates
//
// Returns a static map of specification keys + types + hints per category name.
// Also queries the DB for real distinct values using jsonb_each_text aggregation.
//
// Optional query param:
//   category_id — filter to a single category
//
// SQL showcase: jsonb_each_text, ARRAY_AGG(DISTINCT ...), GROUP BY, LEFT JOIN
// ═══════════════════════════════════════════════════════════════════════════════
export const getSpecTemplates = async (req, res) => {
  try {
    const { category_id } = req.query

    // Static templates — what fields to show per category
    const templates = {
      'Processors': [
        { key: 'cores', label: 'Cores', type: 'number', placeholder: '8' },
        { key: 'threads', label: 'Threads', type: 'number', placeholder: '16' },
        { key: 'base_clock', label: 'Base Clock', type: 'text', placeholder: '3.5 GHz' },
        { key: 'boost_clock', label: 'Boost Clock', type: 'text', placeholder: '5.7 GHz' },
        { key: 'socket', label: 'Socket', type: 'select', options: ['AM4', 'AM5', 'LGA 1700', 'LGA 1851'] },
        { key: 'tdp', label: 'TDP (W)', type: 'number', placeholder: '105' },
        { key: 'cache', label: 'Cache', type: 'text', placeholder: '36 MB' },
        { key: 'architecture', label: 'Architecture', type: 'text', placeholder: 'Zen 4' },
        { key: 'integrated_graphics', label: 'Integrated Graphics', type: 'text', placeholder: 'None' },
      ],
      'Graphics Cards': [
        { key: 'vram', label: 'VRAM', type: 'text', placeholder: '12 GB' },
        { key: 'memory_type', label: 'Memory Type', type: 'select', options: ['GDDR6', 'GDDR6X', 'GDDR7'] },
        { key: 'cuda_cores', label: 'CUDA Cores', type: 'number', placeholder: '10752' },
        { key: 'stream_processors', label: 'Stream Processors (AMD)', type: 'number', placeholder: '6144' },
        { key: 'boost_clock', label: 'Boost Clock', type: 'text', placeholder: '2.52 GHz' },
        { key: 'tdp', label: 'TDP (W)', type: 'number', placeholder: '300' },
        { key: 'ray_tracing', label: 'Ray Tracing', type: 'boolean' },
        { key: 'interface', label: 'Interface', type: 'select', options: ['PCIe 3.0 x16', 'PCIe 4.0 x8', 'PCIe 4.0 x16', 'PCIe 5.0 x16'] },
        { key: 'length_mm', label: 'Length (mm)', type: 'number', placeholder: '300' },
      ],
      'Memory': [
        { key: 'capacity', label: 'Capacity', type: 'text', placeholder: '32 GB' },
        { key: 'speed', label: 'Speed (MHz)', type: 'number', placeholder: '6000' },
        { key: 'type', label: 'Type', type: 'select', options: ['DDR4', 'DDR5'] },
        { key: 'latency', label: 'Latency', type: 'text', placeholder: 'CL30' },
        { key: 'voltage', label: 'Voltage', type: 'text', placeholder: '1.35V' },
        { key: 'modules', label: 'Modules', type: 'number', placeholder: '2' },
        { key: 'rgb', label: 'RGB', type: 'boolean' },
        { key: 'ecc', label: 'ECC', type: 'boolean' },
      ],
      'Storage': [
        { key: 'capacity', label: 'Capacity', type: 'text', placeholder: '2 TB' },
        { key: 'type', label: 'Type', type: 'select', options: ['NVMe SSD', 'SATA SSD', 'HDD'] },
        { key: 'interface', label: 'Interface', type: 'select', options: ['SATA III', 'PCIe 4.0 x4', 'PCIe 5.0 x4'] },
        { key: 'form_factor', label: 'Form Factor', type: 'select', options: ['M.2 2280', '2.5 inch', '3.5 inch'] },
        { key: 'read_speed', label: 'Read Speed', type: 'text', placeholder: '7450 MB/s' },
        { key: 'write_speed', label: 'Write Speed', type: 'text', placeholder: '6900 MB/s' },
        { key: 'endurance_tbw', label: 'Endurance (TBW)', type: 'number', placeholder: '1200' },
        { key: 'cache', label: 'Cache', type: 'text', placeholder: '1 GB LPDDR4' },
      ],
      'Motherboards': [
        { key: 'socket', label: 'Socket', type: 'select', options: ['AM4', 'AM5', 'LGA 1700', 'LGA 1851'] },
        { key: 'chipset', label: 'Chipset', type: 'text', placeholder: 'X670E' },
        { key: 'form_factor', label: 'Form Factor', type: 'select', options: ['Mini-ITX', 'Micro-ATX', 'ATX', 'E-ATX'] },
        { key: 'max_memory', label: 'Max Memory', type: 'text', placeholder: '128 GB' },
        { key: 'memory_slots', label: 'Memory Slots', type: 'number', placeholder: '4' },
        { key: 'memory_type', label: 'Memory Type', type: 'select', options: ['DDR4', 'DDR5'] },
        { key: 'pcie_slots', label: 'PCIe Slots', type: 'number', placeholder: '3' },
        { key: 'm2_slots', label: 'M.2 Slots', type: 'number', placeholder: '3' },
        { key: 'wifi', label: 'WiFi', type: 'select', options: ['None', 'Wi-Fi 6', 'Wi-Fi 6E', 'Wi-Fi 7'] },
        { key: 'usb_ports', label: 'USB Ports', type: 'number', placeholder: '12' },
        { key: 'audio_codec', label: 'Audio Codec', type: 'text', placeholder: 'ALC4080' },
      ],
      'Power Supplies': [
        { key: 'wattage', label: 'Wattage (W)', type: 'number', placeholder: '850' },
        { key: 'efficiency', label: 'Efficiency', type: 'select', options: ['80+ White', '80+ Bronze', '80+ Gold', '80+ Platinum', '80+ Titanium'] },
        { key: 'modular', label: 'Modular', type: 'select', options: ['Non-Modular', 'Semi-Modular', 'Fully Modular'] },
        { key: 'fan_size', label: 'Fan Size', type: 'text', placeholder: '135mm' },
        { key: 'form_factor', label: 'Form Factor', type: 'select', options: ['ATX', 'SFX'] },
        { key: 'protections', label: 'Protections', type: 'text', placeholder: 'OVP/UVP/SCP/OCP/OTP' },
        { key: 'warranty_years', label: 'Warranty (Years)', type: 'number', placeholder: '10' },
        { key: 'cable_type', label: 'Cable Type', type: 'text', placeholder: 'ATX 3.0 / 12VHPWR' },
      ],
      'Cases': [
        { key: 'form_factor', label: 'Form Factor', type: 'select', options: ['Mini-ITX', 'Mini Tower', 'Mid Tower', 'Full Tower'] },
        { key: 'color', label: 'Color', type: 'text', placeholder: 'Black' },
        { key: 'material', label: 'Material', type: 'text', placeholder: 'Steel/Glass' },
        { key: 'max_gpu_length', label: 'Max GPU Length', type: 'text', placeholder: '400mm' },
        { key: 'max_cpu_cooler_height', label: 'Max CPU Cooler Height', type: 'text', placeholder: '170mm' },
        { key: 'drive_bays_35', label: '3.5\" Drive Bays', type: 'number', placeholder: '2' },
        { key: 'drive_bays_25', label: '2.5\" Drive Bays', type: 'number', placeholder: '3' },
        { key: 'fans_included', label: 'Fans Included', type: 'number', placeholder: '3' },
        { key: 'tempered_glass', label: 'Tempered Glass', type: 'boolean' },
        { key: 'usb_front', label: 'Front USB', type: 'text', placeholder: '1x USB-C, 2x USB-A' },
      ],
      'Cooling': [
        { key: 'type', label: 'Type', type: 'select', options: ['Air', 'AIO Liquid'] },
        { key: 'radiator_size', label: 'Radiator Size', type: 'select', options: ['N/A', '120mm', '240mm', '280mm', '360mm', '420mm'] },
        { key: 'fan_count', label: 'Fan Count', type: 'number', placeholder: '3' },
        { key: 'fan_size', label: 'Fan Size', type: 'text', placeholder: '120mm' },
        { key: 'noise_level_dba', label: 'Noise (dBA)', type: 'number', placeholder: '25', step: '0.1' },
        { key: 'tdp_rating', label: 'TDP Rating (W)', type: 'number', placeholder: '250' },
        { key: 'rgb', label: 'RGB', type: 'boolean' },
        { key: 'socket_compatibility', label: 'Socket Compatibility', type: 'text', placeholder: 'AM5, AM4, LGA 1851, LGA 1700' },
      ],
      'Peripherals': [
        { key: 'type', label: 'Device Type', type: 'select', options: ['Keyboard', 'Mouse', 'Headset'] },
        { key: 'connectivity', label: 'Connectivity', type: 'select', options: ['Wired', 'Wireless', 'Wired/Wireless'] },
        { key: 'rgb', label: 'RGB', type: 'boolean' },
      ],
      'Monitors': [
        { key: 'size', label: 'Size', type: 'text', placeholder: '27 inch' },
        { key: 'resolution', label: 'Resolution', type: 'text', placeholder: '2560x1440' },
        { key: 'refresh_rate', label: 'Refresh Rate', type: 'text', placeholder: '165 Hz' },
        { key: 'panel_type', label: 'Panel Type', type: 'select', options: ['IPS', 'VA', 'TN', 'OLED', 'QD-OLED', 'Mini LED'] },
        { key: 'response_time', label: 'Response Time', type: 'text', placeholder: '1ms' },
        { key: 'hdr', label: 'HDR', type: 'text', placeholder: 'HDR600' },
        { key: 'adaptive_sync', label: 'Adaptive Sync', type: 'select', options: ['None', 'FreeSync', 'G-Sync', 'FreeSync/G-Sync'] },
        { key: 'curved', label: 'Curved', type: 'boolean' },
        { key: 'ports', label: 'Ports', type: 'text', placeholder: '2x HDMI, 1x DP, 1x USB-C' },
        { key: 'vesa_mount', label: 'VESA Mount', type: 'boolean' },
      ],
    }

    // Also query DB for existing spec keys + distinct values in the category
    // Uses jsonb_each_text for JSONB decomposition + ARRAY_AGG for value aggregation
    let dbSpecs = {}
    if (category_id) {
      const result = await pool.query(`
        SELECT
          spec.key,
          ARRAY_AGG(DISTINCT spec.value ORDER BY spec.value) AS existing_values,
          COUNT(DISTINCT p.product_id) AS product_count
        FROM products p,
             jsonb_each_text(p.specifications) AS spec(key, value)
        WHERE p.is_active = true
          AND p.specifications IS NOT NULL
          AND p.category_id = $1
        GROUP BY spec.key
        ORDER BY product_count DESC, spec.key
      `, [parseInt(category_id)])

      result.rows.forEach(row => {
        dbSpecs[row.key] = {
          existing_values: row.existing_values,
          product_count: parseInt(row.product_count)
        }
      })
    }

    res.json({ templates, dbSpecs })
  } catch (error) {
    console.error('Error fetching spec templates:', error)
    res.status(500).json({ message: 'Error fetching spec templates', error: error.message })
  }
}
