import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import pool from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function seedProducts() {
  const client = await pool.connect();
  
  try {
    const sqlPath = join(__dirname, '..', 'database', 'seed_products.sql');
    const sql = readFileSync(sqlPath, 'utf8');
    
    console.log('🌱 Running comprehensive product seed...');
    console.log('   This will TRUNCATE existing products and insert ~180 new ones.\n');
    
    await client.query(sql);
    
    // Print summary
    const { rows: counts } = await client.query(`
      SELECT c.name, COUNT(p.product_id) as count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.category_id
      GROUP BY c.name
      ORDER BY c.name
    `);
    
    const { rows: [{ total }] } = await client.query('SELECT COUNT(*) as total FROM products');
    const { rows: [{ reviews }] } = await client.query('SELECT COUNT(*) as reviews FROM reviews');
    const { rows: [{ oos }] } = await client.query('SELECT COUNT(*) as oos FROM products WHERE stock_quantity = 0');
    const { rows: [{ discounted }] } = await client.query('SELECT COUNT(*) as discounted FROM products WHERE discount_percentage > 0');
    const { rows: [{ inactive }] } = await client.query('SELECT COUNT(*) as inactive FROM products WHERE is_active = false');
    
    console.log('✅ Seed complete!\n');
    console.log(`   Total products: ${total}`);
    console.log(`   Total reviews:  ${reviews}`);
    console.log(`   Out of stock:   ${oos}`);
    console.log(`   Discounted:     ${discounted}`);
    console.log(`   Inactive:       ${inactive}`);
    console.log('\n   Per category:');
    counts.forEach(r => console.log(`     ${r.name}: ${r.count}`));
    
    // Show spec key coverage
    const { rows: specKeys } = await client.query(`
      SELECT c.name as category, 
             jsonb_object_keys(p.specifications) as spec_key
      FROM products p
      JOIN categories c ON c.category_id = p.category_id
      WHERE p.specifications IS NOT NULL
      GROUP BY c.name, spec_key
      ORDER BY c.name, spec_key
    `);
    
    const specsByCategory = {};
    specKeys.forEach(r => {
      if (!specsByCategory[r.category]) specsByCategory[r.category] = [];
      if (!specsByCategory[r.category].includes(r.spec_key)) {
        specsByCategory[r.category].push(r.spec_key);
      }
    });
    
    console.log('\n   Spec keys per category:');
    Object.entries(specsByCategory).forEach(([cat, keys]) => {
      console.log(`     ${cat}: ${keys.join(', ')}`);
    });
    
  } catch (error) {
    console.error('❌ Seed failed:', error.message);
    if (error.position) {
      console.error(`   Near SQL position: ${error.position}`);
    }
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seedProducts();
