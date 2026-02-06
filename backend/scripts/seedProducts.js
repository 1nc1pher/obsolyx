import pool from '../config/database.js'

const categories = [
  { name: 'Processors', description: 'CPUs for your PC build' },
  { name: 'Graphics Cards', description: 'GPUs for gaming and productivity' },
  { name: 'Memory', description: 'RAM modules' },
  { name: 'Storage', description: 'SSDs and HDDs' },
  { name: 'Motherboards', description: 'Motherboards for various platforms' },
  { name: 'Power Supplies', description: 'PSUs for your system' },
  { name: 'Cases', description: 'PC cases and chassis' },
  { name: 'Cooling', description: 'Cooling solutions' }
]

const products = [
  {
    name: 'AMD Ryzen 9 7950X',
    description: '16-Core, 32-Thread Desktop Processor',
    brand: 'AMD',
    model: '7950X',
    base_price: 549.99,
    discount_percentage: 10,
    stock_quantity: 25,
    category: 'Processors',
    image_url: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=600'
  },
  {
    name: 'Intel Core i9-14900K',
    description: '24-Core (8P+16E) Desktop Processor',
    brand: 'Intel',
    model: 'i9-14900K',
    base_price: 589.99,
    discount_percentage: 5,
    stock_quantity: 30,
    category: 'Processors',
    image_url: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=600'
  },
  {
    name: 'NVIDIA GeForce RTX 4090',
    description: '24GB GDDR6X Graphics Card',
    brand: 'NVIDIA',
    model: 'RTX 4090',
    base_price: 1599.99,
    discount_percentage: 0,
    stock_quantity: 15,
    category: 'Graphics Cards',
    image_url: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600'
  },
  {
    name: 'AMD Radeon RX 7900 XTX',
    description: '24GB GDDR6 Graphics Card',
    brand: 'AMD',
    model: 'RX 7900 XTX',
    base_price: 999.99,
    discount_percentage: 8,
    stock_quantity: 20,
    category: 'Graphics Cards',
    image_url: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600'
  },
  {
    name: 'Corsair Vengeance DDR5 32GB',
    description: '32GB (2x16GB) DDR5-6000 CL30 Memory',
    brand: 'Corsair',
    model: 'Vengeance DDR5',
    base_price: 139.99,
    discount_percentage: 15,
    stock_quantity: 50,
    category: 'Memory',
    image_url: 'https://images.unsplash.com/photo-1562976540-1502c2145186?w=600'
  },
  {
    name: 'G.Skill Trident Z5 RGB 64GB',
    description: '64GB (2x32GB) DDR5-6400 CL32 Memory',
    brand: 'G.Skill',
    model: 'Trident Z5 RGB',
    base_price: 249.99,
    discount_percentage: 10,
    stock_quantity: 35,
    category: 'Memory',
    image_url: 'https://images.unsplash.com/photo-1562976540-1502c2145186?w=600'
  },
  {
    name: 'Samsung 990 Pro 2TB',
    description: 'NVMe M.2 SSD with Heatsink',
    brand: 'Samsung',
    model: '990 Pro',
    base_price: 179.99,
    discount_percentage: 12,
    stock_quantity: 45,
    category: 'Storage',
    image_url: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600'
  },
  {
    name: 'WD Black SN850X 4TB',
    description: 'NVMe Gen4 M.2 2280 SSD',
    brand: 'Western Digital',
    model: 'SN850X',
    base_price: 299.99,
    discount_percentage: 8,
    stock_quantity: 40,
    category: 'Storage',
    image_url: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600'
  },
  {
    name: 'ASUS ROG Strix X670E-E',
    description: 'AMD X670E ATX Gaming Motherboard',
    brand: 'ASUS',
    model: 'ROG Strix X670E-E',
    base_price: 449.99,
    discount_percentage: 5,
    stock_quantity: 18,
    category: 'Motherboards',
    image_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=600'
  },
  {
    name: 'MSI MPG Z790 Carbon',
    description: 'Intel Z790 ATX Gaming Motherboard',
    brand: 'MSI',
    model: 'MPG Z790 Carbon',
    base_price: 399.99,
    discount_percentage: 10,
    stock_quantity: 22,
    category: 'Motherboards',
    image_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=600'
  },
  {
    name: 'Corsair RM1000e',
    description: '1000W 80+ Gold Fully Modular PSU',
    brand: 'Corsair',
    model: 'RM1000e',
    base_price: 179.99,
    discount_percentage: 0,
    stock_quantity: 30,
    category: 'Power Supplies',
    image_url: 'https://images.unsplash.com/photo-1587202372616-b43abea06c2a?w=600'
  },
  {
    name: 'NZXT H7 Flow',
    description: 'Mid-Tower PC Gaming Case',
    brand: 'NZXT',
    model: 'H7 Flow',
    base_price: 129.99,
    discount_percentage: 15,
    stock_quantity: 25,
    category: 'Cases',
    image_url: 'https://images.unsplash.com/photo-1587831990711-23ca6441447b?w=600'
  },
  {
    name: 'Lian Li O11 Dynamic EVO',
    description: 'Mid-Tower PC Case - White',
    brand: 'Lian Li',
    model: 'O11 Dynamic EVO',
    base_price: 159.99,
    discount_percentage: 8,
    stock_quantity: 20,
    category: 'Cases',
    image_url: 'https://images.unsplash.com/photo-1587831990711-23ca6441447b?w=600'
  },
  {
    name: 'Noctua NH-D15 chromax.black',
    description: 'Premium CPU Cooler',
    brand: 'Noctua',
    model: 'NH-D15',
    base_price: 109.99,
    discount_percentage: 5,
    stock_quantity: 35,
    category: 'Cooling',
    image_url: 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=600'
  },
  {
    name: 'Arctic Liquid Freezer II 360',
    description: '360mm AIO CPU Water Cooler',
    brand: 'Arctic',
    model: 'Liquid Freezer II 360',
    base_price: 129.99,
    discount_percentage: 12,
    stock_quantity: 28,
    category: 'Cooling',
    image_url: 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=600'
  }
]

async function seedDatabase() {
  const client = await pool.connect()
  
  try {
    await client.query('BEGIN')
    
    console.log('Seeding categories...')
    const categoryMap = {}
    
    for (const cat of categories) {
      const result = await client.query(
        `INSERT INTO categories (name, description) 
         VALUES ($1, $2) 
         RETURNING category_id, name`,
        [cat.name, cat.description]
      )
      categoryMap[cat.name] = result.rows[0].category_id
      console.log(`  ✓ ${cat.name}`)
    }
    
    console.log('\nSeeding products...')
    
    for (const product of products) {
      const categoryId = categoryMap[product.category]
      const productResult = await client.query(
        `INSERT INTO products (name, description, brand, model, base_price, discount_percentage, stock_quantity, category_id, is_active) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
         RETURNING product_id`,
        [
          product.name,
          product.description,
          product.brand,
          product.model,
          product.base_price,
          product.discount_percentage,
          product.stock_quantity,
          categoryId
        ]
      )
      
      // Add product image
      const productId = productResult.rows[0].product_id
      await client.query(
        `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
         VALUES ($1, $2, true, 1)`,
        [productId, product.image_url]
      )
      
      console.log(`  ✓ ${product.name}`)
    }
    
    await client.query('COMMIT')
    console.log('\n✅ Database seeded successfully!')
    console.log(`   Added ${categories.length} categories and ${products.length} products`)
    
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('❌ Error seeding database:', error)
  } finally {
    client.release()
    await pool.end()
  }
}

seedDatabase()
