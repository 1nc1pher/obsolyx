# Obsolyx Database Schema Documentation
## DBMS Project - Schema Implementation

**Database:** PostgreSQL 18  
**Database Name:** obsolyx  
**Total Tables:** 17  
**Date:** January 30, 2026

---

## Quick Overview

| # | Table Name | Primary Key | Foreign Keys | Description |
|---|------------|-------------|--------------|-------------|
| 1 | users | user_id | - | User accounts and authentication |
| 2 | categories | category_id | parent_category_id | Product categories (hierarchical) |
| 3 | products | product_id | category_id | Product catalog |
| 4 | product_images | image_id | product_id | Product images |
| 5 | addresses | address_id | user_id | User shipping/billing addresses |
| 6 | shopping_cart | cart_id | user_id | User shopping carts |
| 7 | cart_items | cart_item_id | cart_id, product_id | Items in shopping cart |
| 8 | orders | order_id | user_id, shipping_address_id, billing_address_id | Customer orders |
| 9 | order_items | order_item_id | order_id, product_id | Items in orders |
| 10 | payment_methods | payment_method_id | user_id | Saved payment methods |
| 11 | payments | payment_id | order_id, payment_method_id | Payment transactions |
| 12 | reviews | review_id | product_id, user_id | Product reviews |
| 13 | wishlists | wishlist_id | user_id | User wishlists |
| 14 | wishlist_items | wishlist_item_id | wishlist_id, product_id | Items in wishlists |
| 15 | coupons | coupon_id | - | Discount coupons |
| 16 | shipping_methods | shipping_method_id | - | Available shipping options |
| 17 | notifications | notification_id | user_id | User notifications |

---

## Detailed Table Structures

### Table 1: USERS
```sql
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    phone VARCHAR(20),
    profile_image VARCHAR(500),
    is_admin BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    auth_provider VARCHAR(20) DEFAULT 'local',
    google_id VARCHAR(255),
    facebook_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `user_id`
- UNIQUE: `email`
- NOT NULL: `first_name`, `last_name`, `email`
- DEFAULT: `is_admin = FALSE`, `is_verified = FALSE`, `auth_provider = 'local'`

---

### Table 2: CATEGORIES
```sql
CREATE TABLE IF NOT EXISTS categories (
    category_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    image_url VARCHAR(500),
    parent_category_id INTEGER REFERENCES categories(category_id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `category_id`
- FOREIGN KEY: `parent_category_id` → `categories(category_id)` (self-referencing for hierarchy)
- NOT NULL: `name`
- ON DELETE SET NULL for parent category

---

### Table 3: PRODUCTS
```sql
CREATE TABLE IF NOT EXISTS products (
    product_id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    base_price DECIMAL(10, 2) NOT NULL,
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
```

**Constraints:**
- PRIMARY KEY: `product_id`
- FOREIGN KEY: `category_id` → `categories(category_id)`
- NOT NULL: `name`, `base_price`
- DEFAULT: `discount_percentage = 0`, `stock_quantity = 0`, `is_active = TRUE`

---

### Table 4: PRODUCT_IMAGES
```sql
CREATE TABLE IF NOT EXISTS product_images (
    image_id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
    image_url VARCHAR(500) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `image_id`
- FOREIGN KEY: `product_id` → `products(product_id)` ON DELETE CASCADE
- NOT NULL: `image_url`

---

### Table 5: ADDRESSES
```sql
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
```

**Constraints:**
- PRIMARY KEY: `address_id`
- FOREIGN KEY: `user_id` → `users(user_id)` ON DELETE CASCADE
- NOT NULL: `full_name`, `street_address`, `city`, `state`, `postal_code`

---

### Table 6: SHOPPING_CART
```sql
CREATE TABLE IF NOT EXISTS shopping_cart (
    cart_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `cart_id`
- FOREIGN KEY: `user_id` → `users(user_id)` ON DELETE CASCADE

---

### Table 7: CART_ITEMS
```sql
CREATE TABLE IF NOT EXISTS cart_items (
    cart_item_id SERIAL PRIMARY KEY,
    cart_id INTEGER REFERENCES shopping_cart(cart_id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(cart_id, product_id)
);
```

**Constraints:**
- PRIMARY KEY: `cart_item_id`
- FOREIGN KEY: `cart_id` → `shopping_cart(cart_id)` ON DELETE CASCADE
- FOREIGN KEY: `product_id` → `products(product_id)` ON DELETE CASCADE
- UNIQUE: `(cart_id, product_id)` - Composite unique constraint
- NOT NULL: `quantity`

---

### Table 8: ORDERS
```sql
CREATE TABLE IF NOT EXISTS orders (
    order_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    shipping_address_id INTEGER REFERENCES addresses(address_id) ON DELETE SET NULL,
    billing_address_id INTEGER REFERENCES addresses(address_id) ON DELETE SET NULL,
    order_status VARCHAR(50) DEFAULT 'pending',
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    tax_amount DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_status VARCHAR(50) DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `order_id`
- FOREIGN KEY: `user_id` → `users(user_id)` ON DELETE SET NULL
- FOREIGN KEY: `shipping_address_id` → `addresses(address_id)` ON DELETE SET NULL
- FOREIGN KEY: `billing_address_id` → `addresses(address_id)` ON DELETE SET NULL
- NOT NULL: `subtotal`, `total_amount`

---

### Table 9: ORDER_ITEMS
```sql
CREATE TABLE IF NOT EXISTS order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(product_id) ON DELETE SET NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `order_item_id`
- FOREIGN KEY: `order_id` → `orders(order_id)` ON DELETE CASCADE
- FOREIGN KEY: `product_id` → `products(product_id)` ON DELETE SET NULL
- NOT NULL: `product_name`, `quantity`, `unit_price`, `total_price`

---

### Table 10: PAYMENT_METHODS
```sql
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
```

**Constraints:**
- PRIMARY KEY: `payment_method_id`
- FOREIGN KEY: `user_id` → `users(user_id)` ON DELETE CASCADE
- NOT NULL: `method_type`

---

### Table 11: PAYMENTS
```sql
CREATE TABLE IF NOT EXISTS payments (
    payment_id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
    payment_method_id INTEGER REFERENCES payment_methods(payment_method_id) ON DELETE SET NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    transaction_id VARCHAR(255),
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `payment_id`
- FOREIGN KEY: `order_id` → `orders(order_id)` ON DELETE CASCADE
- FOREIGN KEY: `payment_method_id` → `payment_methods(payment_method_id)` ON DELETE SET NULL
- NOT NULL: `amount`

---

### Table 12: REVIEWS
```sql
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
```

**Constraints:**
- PRIMARY KEY: `review_id`
- FOREIGN KEY: `product_id` → `products(product_id)` ON DELETE CASCADE
- FOREIGN KEY: `user_id` → `users(user_id)` ON DELETE SET NULL
- CHECK: `rating >= 1 AND rating <= 5`
- NOT NULL: `rating`

---

### Table 13: WISHLISTS
```sql
CREATE TABLE IF NOT EXISTS wishlists (
    wishlist_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    name VARCHAR(100) DEFAULT 'My Wishlist',
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `wishlist_id`
- FOREIGN KEY: `user_id` → `users(user_id)` ON DELETE CASCADE

---

### Table 14: WISHLIST_ITEMS
```sql
CREATE TABLE IF NOT EXISTS wishlist_items (
    wishlist_item_id SERIAL PRIMARY KEY,
    wishlist_id INTEGER REFERENCES wishlists(wishlist_id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(wishlist_id, product_id)
);
```

**Constraints:**
- PRIMARY KEY: `wishlist_item_id`
- FOREIGN KEY: `wishlist_id` → `wishlists(wishlist_id)` ON DELETE CASCADE
- FOREIGN KEY: `product_id` → `products(product_id)` ON DELETE CASCADE
- UNIQUE: `(wishlist_id, product_id)`

---

### Table 15: COUPONS
```sql
CREATE TABLE IF NOT EXISTS coupons (
    coupon_id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    discount_type VARCHAR(20) NOT NULL,
    discount_value DECIMAL(10, 2) NOT NULL,
    minimum_order_amount DECIMAL(10, 2) DEFAULT 0,
    max_uses INTEGER,
    used_count INTEGER DEFAULT 0,
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `coupon_id`
- UNIQUE: `code`
- NOT NULL: `code`, `discount_type`, `discount_value`

---

### Table 16: SHIPPING_METHODS
```sql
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
```

**Constraints:**
- PRIMARY KEY: `shipping_method_id`
- NOT NULL: `name`, `base_cost`

---

### Table 17: NOTIFICATIONS
```sql
CREATE TABLE IF NOT EXISTS notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Constraints:**
- PRIMARY KEY: `notification_id`
- FOREIGN KEY: `user_id` → `users(user_id)` ON DELETE CASCADE
- NOT NULL: `type`, `title`

---

## Indexes for Performance Optimization

```sql
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);
```

---

## Sample Data

### Categories (10 records)
- Processors, Graphics Cards, Memory, Storage, Motherboards
- Power Supplies, Cases, Cooling, Peripherals, Monitors

### Products (12 records)
- AMD Ryzen 9 7950X, Intel Core i9-14900K
- NVIDIA GeForce RTX 4090, AMD Radeon RX 7900 XTX
- Corsair Vengeance DDR5 32GB, Samsung 990 Pro 2TB
- ASUS ROG Maximus Z790 Hero, Corsair RM1000x
- NZXT H7 Flow, Noctua NH-D15
- ASUS ROG Swift PG27AQN, Logitech G Pro X Superlight

### Shipping Methods (4 records)
- Standard Shipping ($9.99)
- Express Shipping ($19.99)
- Next Day Delivery ($29.99)
- Free Shipping (orders over $100)

---

## Constraint Summary

| Constraint Type | Count |
|----------------|-------|
| Primary Keys | 17 |
| Foreign Keys | 23 |
| Unique Constraints | 4 |
| Check Constraints | 1 |
| NOT NULL Constraints | 35+ |
| DEFAULT Values | 40+ |

---

*This schema documentation is part of the Obsolyx DBMS Project submission.*
