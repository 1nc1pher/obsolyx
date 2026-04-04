import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import pool from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function appendSeedProductsSafely() {
  const client = await pool.connect();

  try {
    const sqlPath = join(__dirname, '..', 'database', 'seed_products.sql');
    const rawSql = readFileSync(sqlPath, 'utf8');

    const insertStart = rawSql.indexOf('INSERT INTO products');
    const reviewsStart = rawSql.indexOf('-- SEED SOME REVIEWS');

    if (insertStart === -1 || reviewsStart === -1 || reviewsStart <= insertStart) {
      throw new Error('Could not locate product INSERT block boundaries in seed_products.sql');
    }

    const productInsertSql = rawSql.slice(insertStart, reviewsStart).trim();
    const tempInsertSql = productInsertSql.replace('INSERT INTO products', 'INSERT INTO temp_seed_products');

    await client.query('BEGIN');

    const { rows: [{ products_before }] } = await client.query(
      'SELECT COUNT(*)::int AS products_before FROM products'
    );

    const { rows: categoryRows } = await client.query(
      'SELECT category_id, name FROM categories ORDER BY category_id'
    );
    const categoryIds = new Set(categoryRows.map(r => r.category_id));
    for (let i = 1; i <= 10; i += 1) {
      if (!categoryIds.has(i)) {
        throw new Error(
          `Missing required category_id=${i}. Aborting to avoid FK errors. Existing categories: ${categoryRows
            .map(r => `${r.category_id}:${r.name}`)
            .join(', ')}`
        );
      }
    }

    await client.query(`
      CREATE TEMP TABLE temp_seed_products (
        name VARCHAR(255),
        description TEXT,
        base_price DECIMAL(10, 2),
        discount_percentage DECIMAL(5, 2),
        stock_quantity INTEGER,
        category_id INTEGER,
        brand VARCHAR(100),
        model VARCHAR(100),
        specifications JSONB,
        is_active BOOLEAN
      ) ON COMMIT DROP
    `);

    await client.query(tempInsertSql);

    const { rows: [{ temp_total }] } = await client.query(
      'SELECT COUNT(*)::int AS temp_total FROM temp_seed_products'
    );

    const { rows: [{ inserted_count }] } = await client.query(`
      WITH inserted AS (
        INSERT INTO products (
          name,
          description,
          base_price,
          discount_percentage,
          stock_quantity,
          category_id,
          brand,
          model,
          specifications,
          is_active
        )
        SELECT
          t.name,
          t.description,
          t.base_price,
          t.discount_percentage,
          t.stock_quantity,
          t.category_id,
          t.brand,
          t.model,
          t.specifications,
          t.is_active
        FROM temp_seed_products t
        WHERE NOT EXISTS (
          SELECT 1
          FROM products p
          WHERE LOWER(TRIM(p.name)) = LOWER(TRIM(t.name))
            AND COALESCE(LOWER(TRIM(p.brand)), '') = COALESCE(LOWER(TRIM(t.brand)), '')
            AND COALESCE(LOWER(TRIM(p.model)), '') = COALESCE(LOWER(TRIM(t.model)), '')
        )
        RETURNING product_id
      )
      SELECT COUNT(*)::int AS inserted_count FROM inserted
    `);

    const { rows: [{ products_after }] } = await client.query(
      'SELECT COUNT(*)::int AS products_after FROM products'
    );

    await client.query('COMMIT');

    console.log('Safe product append complete.');
    console.log(`Seed rows available: ${temp_total}`);
    console.log(`Inserted new products: ${inserted_count}`);
    console.log(`Products before: ${products_before}`);
    console.log(`Products after:  ${products_after}`);
    console.log(`Skipped as duplicates: ${temp_total - inserted_count}`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Safe append failed:', error.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

appendSeedProductsSafely();
