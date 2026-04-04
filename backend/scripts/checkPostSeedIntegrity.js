import pool from '../config/database.js';

async function runChecks() {
  try {
    const categoryCounts = await pool.query(`
      SELECT c.category_id, c.name, COUNT(p.product_id)::int AS products
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.category_id
      GROUP BY c.category_id, c.name
      ORDER BY c.category_id
    `);

    const orphanCart = await pool.query(`
      SELECT COUNT(*)::int AS orphan_cart_items
      FROM cart_items ci
      LEFT JOIN products p ON p.product_id = ci.product_id
      WHERE p.product_id IS NULL
    `);

    const orphanWishlist = await pool.query(`
      SELECT COUNT(*)::int AS orphan_wishlist_items
      FROM wishlist_items wi
      LEFT JOIN products p ON p.product_id = wi.product_id
      WHERE p.product_id IS NULL
    `);

    const dupTriplets = await pool.query(`
      SELECT COUNT(*)::int AS duplicate_triplets
      FROM (
        SELECT LOWER(TRIM(name)) n,
               COALESCE(LOWER(TRIM(brand)), '') b,
               COALESCE(LOWER(TRIM(model)), '') m,
               COUNT(*) c
        FROM products
        GROUP BY 1, 2, 3
        HAVING COUNT(*) > 1
      ) d
    `);

    console.log('Category product counts:');
    categoryCounts.rows.forEach((r) => {
      console.log(`${r.category_id}. ${r.name}: ${r.products}`);
    });

    console.log('Orphan cart_items:', orphanCart.rows[0].orphan_cart_items);
    console.log('Orphan wishlist_items:', orphanWishlist.rows[0].orphan_wishlist_items);
    console.log('Duplicate name+brand+model groups:', dupTriplets.rows[0].duplicate_triplets);
  } catch (error) {
    console.error('Integrity check failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

runChecks();
