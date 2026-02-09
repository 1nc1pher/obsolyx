import pool from '../config/database.js'

async function fixDuplicateCategories() {
  const client = await pool.connect()
  
  try {
    await client.query('BEGIN')
    
    console.log('Starting duplicate category fix...')
    
    // Update products to use the original category IDs
    const categoryMapping = [
      { old: 20, new: 1, name: 'Processors' },
      { old: 21, new: 2, name: 'Graphics Cards' },
      { old: 22, new: 3, name: 'Memory' },
      { old: 23, new: 4, name: 'Storage' },
      { old: 24, new: 5, name: 'Motherboards' },
      { old: 25, new: 6, name: 'Power Supplies' },
      { old: 26, new: 7, name: 'Cases' },
      { old: 27, new: 8, name: 'Cooling' }
    ]
    
    for (const mapping of categoryMapping) {
      const result = await client.query(
        'UPDATE products SET category_id = $1 WHERE category_id = $2',
        [mapping.new, mapping.old]
      )
      console.log(`✓ Updated ${result.rowCount} products from category ${mapping.old} (${mapping.name}) to ${mapping.new}`)
    }
    
    // Delete duplicate categories
    const deleteResult = await client.query(
      'DELETE FROM categories WHERE category_id IN (20, 21, 22, 23, 24, 25, 26, 27)'
    )
    console.log(`✓ Deleted ${deleteResult.rowCount} duplicate categories`)
    
    await client.query('COMMIT')
    console.log('✅ Successfully fixed duplicate categories!')
    
    // Verify the fix
    const categoriesResult = await pool.query(
      'SELECT name, COUNT(*) as count FROM categories GROUP BY name HAVING COUNT(*) > 1'
    )
    
    if (categoriesResult.rows.length === 0) {
      console.log('✅ No duplicate categories found - fix successful!')
    } else {
      console.log('⚠️ Still have duplicates:', categoriesResult.rows)
    }
    
    // Show final category list
    const finalCategories = await pool.query(
      'SELECT category_id, name FROM categories ORDER BY category_id'
    )
    console.log('\nFinal categories:')
    console.table(finalCategories.rows)
    
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('❌ Error fixing duplicate categories:', error.message)
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}

fixDuplicateCategories()
