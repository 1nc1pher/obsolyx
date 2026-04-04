import pool from '../config/database.js'

export const createTables = async () => {
  try {
    // Roles table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS roles (
        role_id SERIAL PRIMARY KEY,
        role_name VARCHAR(50) UNIQUE NOT NULL
      )
    `)

    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        phone_number VARCHAR(20),
        role_id INTEGER REFERENCES roles(role_id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Addresses table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS addresses (
        address_id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
        street VARCHAR(255) NOT NULL,
        city VARCHAR(100) NOT NULL,
        zip_code VARCHAR(20) NOT NULL,
        country VARCHAR(100) NOT NULL,
        label VARCHAR(50) DEFAULT 'Home',
        is_default BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Categories table (self-referencing for parent categories)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        category_id SERIAL PRIMARY KEY,
        category_name VARCHAR(100) NOT NULL,
        parent_category_id INTEGER REFERENCES categories(category_id),
        image_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Products table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        product_id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        brand VARCHAR(100),
        base_price DECIMAL(10, 2) NOT NULL,
        category_id INTEGER REFERENCES categories(category_id),
        image_url VARCHAR(500),
        images TEXT[], 
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Inventory table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS inventory (
        inventory_id SERIAL PRIMARY KEY,
        product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
        stock_quantity INTEGER DEFAULT 0,
        warehouse_location VARCHAR(100),
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Specifications table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS specifications (
        spec_id SERIAL PRIMARY KEY,
        spec_name VARCHAR(100) NOT NULL,
        unit VARCHAR(50)
      )
    `)

    // Product Specifications (junction table with value)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS product_specifications (
        id SERIAL PRIMARY KEY,
        product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
        spec_id INTEGER REFERENCES specifications(spec_id) ON DELETE CASCADE,
        value VARCHAR(255) NOT NULL,
        UNIQUE(product_id, spec_id)
      )
    `)

    // Cart table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS carts (
        cart_id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Cart Items table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS cart_items (
        cart_item_id SERIAL PRIMARY KEY,
        cart_id INTEGER REFERENCES carts(cart_id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
        quantity INTEGER NOT NULL DEFAULT 1,
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(cart_id, product_id)
      )
    `)

    // Reviews table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        review_id SERIAL PRIMARY KEY,
        product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
        rating INTEGER CHECK (rating >= 1 AND rating <= 5),
        comment TEXT,
        review_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Orders table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        order_id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(user_id),
        order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        order_status VARCHAR(50) DEFAULT 'pending',
        total_amount DECIMAL(10, 2) NOT NULL,
        shipping_address_id INTEGER REFERENCES addresses(address_id),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Order Items table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        order_item_id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(product_id),
        quantity INTEGER NOT NULL,
        price_at_purchase DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Payment table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS payments (
        payment_id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
        payment_method VARCHAR(50) NOT NULL,
        payment_status VARCHAR(50) DEFAULT 'pending',
        transaction_reference VARCHAR(255),
        paid_at TIMESTAMP
      )
    `)

    // Shipment table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS shipments (
        shipment_id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
        tracking_number VARCHAR(100),
        carrier_name VARCHAR(100),
        estimated_arrival DATE,
        shipment_status VARCHAR(50) DEFAULT 'processing',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Returns table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS returns (
        return_id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
        requested_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
        return_reason TEXT,
        customer_message TEXT,
        admin_message TEXT,
        return_status VARCHAR(50) DEFAULT 'requested',
        admin_action VARCHAR(50) DEFAULT 'pending',
        replacement_product_id INTEGER REFERENCES products(product_id) ON DELETE SET NULL,
        resolved_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
        resolved_at TIMESTAMP,
        requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Return Items table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS return_items (
        return_item_id SERIAL PRIMARY KEY,
        return_id INTEGER REFERENCES returns(return_id) ON DELETE CASCADE,
        order_item_id INTEGER REFERENCES order_items(order_item_id),
        reason TEXT,
        condition VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Notifications table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        notification_id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT,
        related_order_id INTEGER REFERENCES orders(order_id) ON DELETE SET NULL,
        related_return_id INTEGER REFERENCES returns(return_id) ON DELETE SET NULL,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Insert default roles
    await pool.query(`
      INSERT INTO roles (role_name) VALUES ('customer'), ('admin'), ('seller')
      ON CONFLICT (role_name) DO NOTHING
    `)

    // Insert PC parts categories
    await pool.query(`
      INSERT INTO categories (category_name, image_url) VALUES 
        ('Processors (CPU)', '/images/categories/cpu.png'),
        ('Graphics Cards (GPU)', '/images/categories/gpu.png'),
        ('Motherboards', '/images/categories/motherboard.png'),
        ('Memory (RAM)', '/images/categories/ram.png'),
        ('Storage', '/images/categories/storage.png'),
        ('Power Supplies (PSU)', '/images/categories/psu.png'),
        ('PC Cases', '/images/categories/case.png'),
        ('Cooling', '/images/categories/cooling.png'),
        ('Peripherals', '/images/categories/peripherals.png'),
        ('Monitors', '/images/categories/monitor.png')
      ON CONFLICT DO NOTHING
    `)

    // Insert common specifications
    await pool.query(`
      INSERT INTO specifications (spec_name, unit) VALUES 
        ('Clock Speed', 'GHz'),
        ('Cores', ''),
        ('Threads', ''),
        ('Memory Size', 'GB'),
        ('Memory Type', ''),
        ('TDP', 'W'),
        ('Socket', ''),
        ('Form Factor', ''),
        ('Capacity', 'GB'),
        ('Speed', 'MHz'),
        ('Interface', ''),
        ('Wattage', 'W'),
        ('Efficiency Rating', ''),
        ('RGB', ''),
        ('Dimensions', 'mm')
      ON CONFLICT DO NOTHING
    `)

    console.log('Database tables created successfully')
  } catch (error) {
    console.error('Error creating tables:', error)
    throw error
  }
}

// Run this function to initialize the database
createTables()
