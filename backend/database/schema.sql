
-- Roles table
CREATE TABLE IF NOT EXISTS roles (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default roles
INSERT INTO roles (role_name) VALUES ('buyer'), ('admin'), ('super_admin'), ('delivery_man') ON CONFLICT (role_name) DO NOTHING;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    phone VARCHAR(20),
    profile_image VARCHAR(500),
    role_id INTEGER NOT NULL DEFAULT 1 REFERENCES roles(role_id) ON DELETE RESTRICT,
    is_verified BOOLEAN DEFAULT FALSE,
    auth_provider VARCHAR(20) DEFAULT 'local',
    google_id VARCHAR(255),
    facebook_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    category_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    image_url VARCHAR(500),
    parent_category_id INTEGER REFERENCES categories(category_id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
    product_id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    base_price DECIMAL(10, 2) NOT NULL,
    purchase_cost DECIMAL(10, 2) NOT NULL DEFAULT 0,
    discount_percentage DECIMAL(5, 2) DEFAULT 0,
    stock_quantity INTEGER DEFAULT 0,
    category_id INTEGER REFERENCES categories(category_id) ON DELETE SET NULL,
    brand VARCHAR(100),
    model VARCHAR(100),
    specifications JSONB,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Product Images table
CREATE TABLE IF NOT EXISTS product_images (
    image_id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
    image_url VARCHAR(500) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Addresses table
CREATE TABLE IF NOT EXISTS addresses (
    address_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    address_type VARCHAR(50) DEFAULT 'shipping',
    full_name VARCHAR(200) NOT NULL,
    phone VARCHAR(20),
    street_address VARCHAR(500) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    country VARCHAR(100) DEFAULT 'United States',
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shopping Cart table
CREATE TABLE IF NOT EXISTS shopping_cart (
    cart_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cart Items table
CREATE TABLE IF NOT EXISTS cart_items (
    cart_item_id SERIAL PRIMARY KEY,
    cart_id INTEGER REFERENCES shopping_cart(cart_id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(cart_id, product_id)
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    order_id SERIAL PRIMARY KEY,
    order_tracking_id VARCHAR(40) UNIQUE,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    shipping_address_id INTEGER REFERENCES addresses(address_id) ON DELETE SET NULL,
    billing_address_id INTEGER REFERENCES addresses(address_id) ON DELETE SET NULL,
    order_status VARCHAR(50) DEFAULT 'pending',
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    tax_amount DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_status VARCHAR(50) DEFAULT 'pending',
    delivery_person_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    delivery_fee DECIMAL(10, 2) DEFAULT 0,
    delivery_commission DECIMAL(10, 2) DEFAULT 0,
    delivery_picked_at TIMESTAMP,
    delivered_at TIMESTAMP,
    customer_confirmed_at TIMESTAMP,
    delivery_payment_status VARCHAR(50) DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Order Items table
CREATE TABLE IF NOT EXISTS order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(product_id) ON DELETE SET NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    unit_cost_at_purchase DECIMAL(10, 2),
    total_price DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Payment Methods table
CREATE TABLE IF NOT EXISTS payment_methods (
    payment_method_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    method_type VARCHAR(50) NOT NULL,
    card_last_four VARCHAR(4),
    card_brand VARCHAR(50),
    expiry_month INTEGER,
    expiry_year INTEGER,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
    payment_id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
    payment_method VARCHAR(50) DEFAULT 'cash_on_delivery',
    payment_method_id INTEGER REFERENCES payment_methods(payment_method_id) ON DELETE SET NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    payment_status VARCHAR(50) DEFAULT 'pending',
    transaction_id VARCHAR(255),
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
    review_id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    title VARCHAR(255),
    comment TEXT,
    is_verified_purchase BOOLEAN DEFAULT FALSE,
    helpful_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Wishlists table
CREATE TABLE IF NOT EXISTS wishlists (
    wishlist_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    name VARCHAR(100) DEFAULT 'My Wishlist',
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Wishlist Items table
CREATE TABLE IF NOT EXISTS wishlist_items (
    wishlist_item_id SERIAL PRIMARY KEY,
    wishlist_id INTEGER REFERENCES wishlists(wishlist_id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(wishlist_id, product_id)
);

-- Shipping Methods table
CREATE TABLE IF NOT EXISTS shipping_methods (
    shipping_method_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    base_cost DECIMAL(10, 2) NOT NULL,
    estimated_days_min INTEGER,
    estimated_days_max INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Returns table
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
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

-- Return Items table
CREATE TABLE IF NOT EXISTS return_items (
    return_item_id SERIAL PRIMARY KEY,
    return_id INTEGER REFERENCES returns(return_id) ON DELETE CASCADE,
    order_item_id INTEGER REFERENCES order_items(order_item_id),
    requested_quantity INTEGER NOT NULL DEFAULT 1,
    reason TEXT,
    condition VARCHAR(50),
    CONSTRAINT return_items_requested_quantity_chk CHECK (requested_quantity >= 1),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications table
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
);

CREATE OR REPLACE FUNCTION set_order_tracking_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.order_id IS NULL THEN
        NEW.order_id := nextval(pg_get_serial_sequence('orders', 'order_id'));
    END IF;

    IF NEW.order_tracking_id IS NULL OR LENGTH(TRIM(NEW.order_tracking_id)) = 0 THEN
        NEW.order_tracking_id := CONCAT(
            'OBS-',
            TO_CHAR(COALESCE(NEW.created_at, CURRENT_TIMESTAMP), 'YYYYMMDD'),
            '-',
            LPAD(COALESCE(NEW.order_id, 0)::TEXT, 8, '0')
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_set_order_tracking_id ON orders;
CREATE TRIGGER trg_set_order_tracking_id
BEFORE INSERT ON orders
FOR EACH ROW
EXECUTE FUNCTION set_order_tracking_id();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_person ON orders(delivery_person_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tracking_id ON orders(order_tracking_id);
CREATE INDEX IF NOT EXISTS idx_returns_order_status ON returns(order_id, return_status);
CREATE INDEX IF NOT EXISTS idx_returns_requested_by ON returns(requested_by);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);

-- Insert sample categories
INSERT INTO categories (name, description, image_url) VALUES
('Processors', 'CPUs and processors from top brands', '/images/categories/processors.jpg'),
('Graphics Cards', 'GPUs for gaming and professional use', '/images/categories/graphics-cards.jpg'),
('Memory', 'RAM modules for all systems', '/images/categories/memory.jpg'),
('Storage', 'SSDs, HDDs, and NVMe drives', '/images/categories/storage.jpg'),
('Motherboards', 'Motherboards for Intel and AMD', '/images/categories/motherboards.jpg'),
('Power Supplies', 'PSUs for reliable power delivery', '/images/categories/power-supplies.jpg'),
('Cases', 'PC cases in various sizes and styles', '/images/categories/cases.jpg'),
('Cooling', 'Air and liquid cooling solutions', '/images/categories/cooling.jpg'),
('Peripherals', 'Keyboards, mice, and accessories', '/images/categories/peripherals.jpg'),
('Monitors', 'Gaming and professional monitors', '/images/categories/monitors.jpg')
ON CONFLICT DO NOTHING;

-- Insert sample products
INSERT INTO products (name, description, base_price, discount_percentage, stock_quantity, category_id, brand, model, specifications) VALUES
('AMD Ryzen 9 7950X', '16-core, 32-thread desktop processor with 5.7GHz boost clock', 549.99, 10, 25, 1, 'AMD', 'Ryzen 9 7950X', '{"cores": 16, "threads": 32, "base_clock": "4.5GHz", "boost_clock": "5.7GHz", "tdp": "170W"}'),
('Intel Core i9-14900K', '24-core (8P+16E) desktop processor with up to 6.0GHz', 589.99, 5, 30, 1, 'Intel', 'Core i9-14900K', '{"cores": 24, "threads": 32, "base_clock": "3.2GHz", "boost_clock": "6.0GHz", "tdp": "125W"}'),
('NVIDIA GeForce RTX 4090', 'Flagship gaming GPU with 24GB GDDR6X', 1599.99, 0, 15, 2, 'NVIDIA', 'RTX 4090', '{"memory": "24GB GDDR6X", "cuda_cores": 16384, "boost_clock": "2.52GHz"}'),
('AMD Radeon RX 7900 XTX', 'High-end AMD GPU with 24GB GDDR6', 999.99, 8, 20, 2, 'AMD', 'RX 7900 XTX', '{"memory": "24GB GDDR6", "stream_processors": 6144, "boost_clock": "2.5GHz"}'),
('Corsair Vengeance DDR5 32GB', '32GB (2x16GB) DDR5-6000 memory kit', 139.99, 15, 50, 3, 'Corsair', 'Vengeance DDR5', '{"capacity": "32GB", "speed": "6000MHz", "latency": "CL36", "voltage": "1.35V"}'),
('Samsung 990 Pro 2TB', 'High-performance NVMe SSD with 7450MB/s read', 179.99, 12, 40, 4, 'Samsung', '990 Pro', '{"capacity": "2TB", "read_speed": "7450MB/s", "write_speed": "6900MB/s", "interface": "PCIe 4.0"}'),
('ASUS ROG Maximus Z790 Hero', 'Premium Intel Z790 motherboard for enthusiasts', 629.99, 0, 12, 5, 'ASUS', 'ROG Maximus Z790 Hero', '{"socket": "LGA 1700", "chipset": "Z790", "memory_slots": 4, "max_memory": "192GB"}'),
('Corsair RM1000x', '1000W 80+ Gold fully modular PSU', 189.99, 10, 35, 6, 'Corsair', 'RM1000x', '{"wattage": "1000W", "efficiency": "80+ Gold", "modular": "Full", "fan_size": "135mm"}'),
('NZXT H7 Flow', 'Mid-tower ATX case with excellent airflow', 129.99, 5, 28, 7, 'NZXT', 'H7 Flow', '{"form_factor": "Mid-Tower", "motherboard_support": "ATX", "gpu_clearance": "400mm"}'),
('Noctua NH-D15', 'Premium dual-tower CPU air cooler', 109.99, 0, 45, 8, 'Noctua', 'NH-D15', '{"type": "Air Cooler", "fans": 2, "height": "165mm", "tdp": "250W"}'),
('ASUS ROG Swift PG27AQN', '27" 1440p 360Hz gaming monitor', 899.99, 7, 18, 10, 'ASUS', 'ROG Swift PG27AQN', '{"size": "27 inch", "resolution": "2560x1440", "refresh_rate": "360Hz", "panel": "IPS"}'),
('Logitech G Pro X Superlight', 'Ultra-lightweight wireless gaming mouse', 159.99, 20, 60, 9, 'Logitech', 'G Pro X Superlight', '{"weight": "63g", "sensor": "HERO 25K", "battery": "70 hours", "wireless": true}')
ON CONFLICT DO NOTHING;

-- Product images are populated from uploads or explicit product image seed scripts.
-- Do not insert legacy placeholder URLs here.

-- Insert shipping methods
INSERT INTO shipping_methods (name, description, base_cost, estimated_days_min, estimated_days_max) VALUES
('Standard Shipping', 'Delivered in 5-7 business days', 9.99, 5, 7),
('Express Shipping', 'Delivered in 2-3 business days', 19.99, 2, 3),
('Next Day Delivery', 'Delivered next business day', 29.99, 1, 1),
('Free Shipping', 'Free shipping on orders over $100', 0.00, 7, 10)
ON CONFLICT DO NOTHING;

COMMIT;
