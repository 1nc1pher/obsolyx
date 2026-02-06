# Obsolyx E-Commerce Platform - Entity Relationship Diagram (ERD)
## DBMS Project Documentation

**Project Name:** Obsolyx - PC Parts E-Commerce Platform  
**Database:** PostgreSQL 18  
**Date:** January 30, 2026  

---

## 1. Entity Relationship Diagram (Visual Representation)

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                    OBSOLYX DATABASE - ENTITY RELATIONSHIP DIAGRAM                                   │
└─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘

                                          ┌─────────────────┐
                                          │   CATEGORIES    │
                                          ├─────────────────┤
                                          │ PK category_id  │◄─────┐ (Self-referencing)
                                          │    name         │      │
                                          │    description  │      │
                                          │    image_url    │      │
                                          │ FK parent_cat_id├──────┘
                                          │    created_at   │
                                          └────────┬────────┘
                                                   │
                                                   │ 1:N
                                                   ▼
┌─────────────────┐     1:N      ┌─────────────────┐     N:1      ┌─────────────────┐
│     USERS       │◄─────────────┤    PRODUCTS     ├─────────────►│  PRODUCT_IMAGES │
├─────────────────┤              ├─────────────────┤              ├─────────────────┤
│ PK user_id      │              │ PK product_id   │              │ PK image_id     │
│    first_name   │              │    name         │              │ FK product_id   │
│    last_name    │              │    description  │              │    image_url    │
│    email        │              │    base_price   │              │    is_primary   │
│    password_hash│              │    discount_%   │              │    display_order│
│    phone        │              │    stock_qty    │              │    created_at   │
│    profile_image│              │ FK category_id  │              └─────────────────┘
│    is_admin     │              │    brand        │
│    is_verified  │              │    model        │
│    auth_provider│              │    specifications│
│    google_id    │              │    is_active    │
│    facebook_id  │              │    created_at   │
│    created_at   │              │    updated_at   │
│    updated_at   │              └────────┬────────┘
└────────┬────────┘                       │
         │                                │
         │                                │
    ┌────┴────────────────────────────────┼────────────────────────────────────┐
    │                                     │                                     │
    │ 1:N                                 │ 1:N                                 │ 1:N
    ▼                                     ▼                                     ▼
┌─────────────────┐              ┌─────────────────┐              ┌─────────────────┐
│   ADDRESSES     │              │    REVIEWS      │              │   WISHLISTS     │
├─────────────────┤              ├─────────────────┤              ├─────────────────┤
│ PK address_id   │              │ PK review_id    │              │ PK wishlist_id  │
│ FK user_id      │              │ FK product_id   │              │ FK user_id      │
│    address_type │              │ FK user_id      │              │    name         │
│    full_name    │              │    rating (1-5) │              │    is_public    │
│    phone        │              │    title        │              │    created_at   │
│    street_addr  │              │    comment      │              └────────┬────────┘
│    city         │              │    is_verified  │                       │
│    state        │              │    helpful_count│                       │ 1:N
│    postal_code  │              │    created_at   │                       ▼
│    country      │              │    updated_at   │              ┌─────────────────┐
│    is_default   │              └─────────────────┘              │ WISHLIST_ITEMS  │
│    created_at   │                                               ├─────────────────┤
└────────┬────────┘                                               │ PK wishlist_item│
         │                                                        │ FK wishlist_id  │
         │                                                        │ FK product_id   │
         │                                                        │    added_at     │
         │                                                        └─────────────────┘
         │
         │
    ┌────┴────────────────────────────────────────────────────────────────────────┐
    │                                                                              │
    │ 1:N                                                                          │
    ▼                                                                              │
┌─────────────────┐     1:N      ┌─────────────────┐     N:1      ┌────────────────┴┐
│ SHOPPING_CART   │◄─────────────┤   CART_ITEMS    ├─────────────►│    PRODUCTS     │
├─────────────────┤              ├─────────────────┤              │   (see above)   │
│ PK cart_id      │              │ PK cart_item_id │              └─────────────────┘
│ FK user_id      │              │ FK cart_id      │
│    created_at   │              │ FK product_id   │
│    updated_at   │              │    quantity     │
└─────────────────┘              │    added_at     │
                                 └─────────────────┘


┌─────────────────┐     1:N      ┌─────────────────┐     N:1      ┌─────────────────┐
│     USERS       │◄─────────────┤     ORDERS      ├─────────────►│   ADDRESSES     │
│   (see above)   │              ├─────────────────┤              │   (see above)   │
└─────────────────┘              │ PK order_id     │              └─────────────────┘
                                 │ FK user_id      │
                                 │ FK shipping_addr│
                                 │ FK billing_addr │
                                 │    order_status │
                                 │    subtotal     │
                                 │    shipping_cost│
                                 │    tax_amount   │
                                 │    total_amount │
                                 │    payment_status│
                                 │    notes        │
                                 │    created_at   │
                                 │    updated_at   │
                                 └────────┬────────┘
                                          │
              ┌───────────────────────────┼───────────────────────────┐
              │                           │                           │
              │ 1:N                       │ 1:N                       │ 1:1
              ▼                           ▼                           ▼
┌─────────────────┐              ┌─────────────────┐      ┌─────────────────┐
│  ORDER_ITEMS    │              │    PAYMENTS     │      │   SHIPMENTS     │
├─────────────────┤              ├─────────────────┤      ├─────────────────┤
│ PK order_item_id│              │ PK payment_id   │      │ (if implemented)│
│ FK order_id     │              │ FK order_id     │      │ FK order_id     │
│ FK product_id   │              │ FK payment_method│      │    tracking_no  │
│    product_name │              │    amount       │      │    carrier      │
│    quantity     │              │    status       │      │    status       │
│    unit_price   │              │    transaction_id│      └─────────────────┘
│    total_price  │              │    payment_date │
│    created_at   │              └────────┬────────┘
└─────────────────┘                       │
                                          │ N:1
                                          ▼
                                 ┌─────────────────┐
                                 │ PAYMENT_METHODS │
                                 ├─────────────────┤
                                 │ PK payment_method_id│
                                 │ FK user_id      │
                                 │    method_type  │
                                 │    card_last_four│
                                 │    card_brand   │
                                 │    expiry_month │
                                 │    expiry_year  │
                                 │    is_default   │
                                 │    created_at   │
                                 └─────────────────┘


┌─────────────────┐                                      ┌─────────────────┐
│    COUPONS      │                                      │SHIPPING_METHODS │
├─────────────────┤                                      ├─────────────────┤
│ PK coupon_id    │                                      │ PK ship_method_id│
│    code         │                                      │    name         │
│    description  │                                      │    description  │
│    discount_type│                                      │    base_cost    │
│    discount_val │                                      │    est_days_min │
│    min_order_amt│                                      │    est_days_max │
│    max_uses     │                                      │    is_active    │
│    used_count   │                                      │    created_at   │
│    start_date   │                                      └─────────────────┘
│    end_date     │
│    is_active    │
│    created_at   │
└─────────────────┘


┌─────────────────┐
│  NOTIFICATIONS  │
├─────────────────┤
│ PK notification_id│
│ FK user_id      │
│    type         │
│    title        │
│    message      │
│    is_read      │
│    created_at   │
└─────────────────┘
```

---

## 2. Entities and Attributes (Detailed)

### 2.1 USERS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| user_id | SERIAL | PRIMARY KEY | Unique user identifier |
| first_name | VARCHAR(100) | NOT NULL | User's first name |
| last_name | VARCHAR(100) | NOT NULL | User's last name |
| email | VARCHAR(255) | UNIQUE, NOT NULL | User's email address |
| password_hash | VARCHAR(255) | - | Hashed password |
| phone | VARCHAR(20) | - | Phone number |
| profile_image | VARCHAR(500) | - | Profile picture URL |
| is_admin | BOOLEAN | DEFAULT FALSE | Admin privilege flag |
| is_verified | BOOLEAN | DEFAULT FALSE | Email verification status |
| auth_provider | VARCHAR(20) | DEFAULT 'local' | OAuth provider (local/google/facebook) |
| google_id | VARCHAR(255) | - | Google OAuth ID |
| facebook_id | VARCHAR(255) | - | Facebook OAuth ID |
| created_at | TIMESTAMP | DEFAULT NOW() | Account creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

### 2.2 CATEGORIES
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| category_id | SERIAL | PRIMARY KEY | Unique category identifier |
| name | VARCHAR(100) | NOT NULL | Category name |
| description | TEXT | - | Category description |
| image_url | VARCHAR(500) | - | Category image URL |
| parent_category_id | INTEGER | FOREIGN KEY (self) | Parent category for hierarchy |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

### 2.3 PRODUCTS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| product_id | SERIAL | PRIMARY KEY | Unique product identifier |
| name | VARCHAR(255) | NOT NULL | Product name |
| description | TEXT | - | Product description |
| base_price | DECIMAL(10,2) | NOT NULL | Base price |
| discount_percentage | DECIMAL(5,2) | DEFAULT 0 | Discount percentage |
| stock_quantity | INTEGER | DEFAULT 0 | Available stock |
| category_id | INTEGER | FOREIGN KEY | Reference to categories |
| brand | VARCHAR(100) | - | Product brand |
| model | VARCHAR(100) | - | Product model |
| specifications | JSONB | - | Technical specifications |
| is_active | BOOLEAN | DEFAULT TRUE | Product visibility |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

### 2.4 PRODUCT_IMAGES
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| image_id | SERIAL | PRIMARY KEY | Unique image identifier |
| product_id | INTEGER | FOREIGN KEY | Reference to products |
| image_url | VARCHAR(500) | NOT NULL | Image URL |
| is_primary | BOOLEAN | DEFAULT FALSE | Primary image flag |
| display_order | INTEGER | DEFAULT 0 | Display order |
| created_at | TIMESTAMP | DEFAULT NOW() | Upload timestamp |

### 2.5 ADDRESSES
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| address_id | SERIAL | PRIMARY KEY | Unique address identifier |
| user_id | INTEGER | FOREIGN KEY | Reference to users |
| address_type | VARCHAR(50) | DEFAULT 'shipping' | Type (shipping/billing) |
| full_name | VARCHAR(200) | NOT NULL | Recipient name |
| phone | VARCHAR(20) | - | Contact phone |
| street_address | VARCHAR(500) | NOT NULL | Street address |
| city | VARCHAR(100) | NOT NULL | City |
| state | VARCHAR(100) | NOT NULL | State/Province |
| postal_code | VARCHAR(20) | NOT NULL | ZIP/Postal code |
| country | VARCHAR(100) | DEFAULT 'United States' | Country |
| is_default | BOOLEAN | DEFAULT FALSE | Default address flag |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

### 2.6 SHOPPING_CART
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| cart_id | SERIAL | PRIMARY KEY | Unique cart identifier |
| user_id | INTEGER | FOREIGN KEY | Reference to users |
| created_at | TIMESTAMP | DEFAULT NOW() | Cart creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

### 2.7 CART_ITEMS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| cart_item_id | SERIAL | PRIMARY KEY | Unique cart item identifier |
| cart_id | INTEGER | FOREIGN KEY | Reference to shopping_cart |
| product_id | INTEGER | FOREIGN KEY | Reference to products |
| quantity | INTEGER | NOT NULL, DEFAULT 1 | Item quantity |
| added_at | TIMESTAMP | DEFAULT NOW() | Added timestamp |
| - | - | UNIQUE(cart_id, product_id) | Prevent duplicate items |

### 2.8 ORDERS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| order_id | SERIAL | PRIMARY KEY | Unique order identifier |
| user_id | INTEGER | FOREIGN KEY | Reference to users |
| shipping_address_id | INTEGER | FOREIGN KEY | Reference to addresses |
| billing_address_id | INTEGER | FOREIGN KEY | Reference to addresses |
| order_status | VARCHAR(50) | DEFAULT 'pending' | Order status |
| subtotal | DECIMAL(10,2) | NOT NULL | Order subtotal |
| shipping_cost | DECIMAL(10,2) | DEFAULT 0 | Shipping cost |
| tax_amount | DECIMAL(10,2) | DEFAULT 0 | Tax amount |
| total_amount | DECIMAL(10,2) | NOT NULL | Total order amount |
| payment_status | VARCHAR(50) | DEFAULT 'pending' | Payment status |
| notes | TEXT | - | Order notes |
| created_at | TIMESTAMP | DEFAULT NOW() | Order timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

### 2.9 ORDER_ITEMS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| order_item_id | SERIAL | PRIMARY KEY | Unique order item identifier |
| order_id | INTEGER | FOREIGN KEY | Reference to orders |
| product_id | INTEGER | FOREIGN KEY | Reference to products |
| product_name | VARCHAR(255) | NOT NULL | Product name (snapshot) |
| quantity | INTEGER | NOT NULL | Item quantity |
| unit_price | DECIMAL(10,2) | NOT NULL | Unit price at purchase |
| total_price | DECIMAL(10,2) | NOT NULL | Total item price |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

### 2.10 PAYMENT_METHODS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| payment_method_id | SERIAL | PRIMARY KEY | Unique payment method identifier |
| user_id | INTEGER | FOREIGN KEY | Reference to users |
| method_type | VARCHAR(50) | NOT NULL | Type (credit_card, paypal, etc.) |
| card_last_four | VARCHAR(4) | - | Last 4 digits of card |
| card_brand | VARCHAR(50) | - | Card brand (Visa, Mastercard) |
| expiry_month | INTEGER | - | Card expiry month |
| expiry_year | INTEGER | - | Card expiry year |
| is_default | BOOLEAN | DEFAULT FALSE | Default payment method |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

### 2.11 PAYMENTS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| payment_id | SERIAL | PRIMARY KEY | Unique payment identifier |
| order_id | INTEGER | FOREIGN KEY | Reference to orders |
| payment_method_id | INTEGER | FOREIGN KEY | Reference to payment_methods |
| amount | DECIMAL(10,2) | NOT NULL | Payment amount |
| status | VARCHAR(50) | DEFAULT 'pending' | Payment status |
| transaction_id | VARCHAR(255) | - | External transaction ID |
| payment_date | TIMESTAMP | DEFAULT NOW() | Payment timestamp |

### 2.12 REVIEWS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| review_id | SERIAL | PRIMARY KEY | Unique review identifier |
| product_id | INTEGER | FOREIGN KEY | Reference to products |
| user_id | INTEGER | FOREIGN KEY | Reference to users |
| rating | INTEGER | CHECK (1-5), NOT NULL | Rating (1-5 stars) |
| title | VARCHAR(255) | - | Review title |
| comment | TEXT | - | Review text |
| is_verified_purchase | BOOLEAN | DEFAULT FALSE | Verified purchase flag |
| helpful_count | INTEGER | DEFAULT 0 | Helpful votes count |
| created_at | TIMESTAMP | DEFAULT NOW() | Review timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

### 2.13 WISHLISTS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| wishlist_id | SERIAL | PRIMARY KEY | Unique wishlist identifier |
| user_id | INTEGER | FOREIGN KEY | Reference to users |
| name | VARCHAR(100) | DEFAULT 'My Wishlist' | Wishlist name |
| is_public | BOOLEAN | DEFAULT FALSE | Public visibility |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

### 2.14 WISHLIST_ITEMS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| wishlist_item_id | SERIAL | PRIMARY KEY | Unique wishlist item identifier |
| wishlist_id | INTEGER | FOREIGN KEY | Reference to wishlists |
| product_id | INTEGER | FOREIGN KEY | Reference to products |
| added_at | TIMESTAMP | DEFAULT NOW() | Added timestamp |
| - | - | UNIQUE(wishlist_id, product_id) | Prevent duplicates |

### 2.15 COUPONS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| coupon_id | SERIAL | PRIMARY KEY | Unique coupon identifier |
| code | VARCHAR(50) | UNIQUE, NOT NULL | Coupon code |
| description | TEXT | - | Coupon description |
| discount_type | VARCHAR(20) | NOT NULL | Type (percentage, fixed) |
| discount_value | DECIMAL(10,2) | NOT NULL | Discount value |
| minimum_order_amount | DECIMAL(10,2) | DEFAULT 0 | Minimum order requirement |
| max_uses | INTEGER | - | Maximum usage limit |
| used_count | INTEGER | DEFAULT 0 | Times used |
| start_date | TIMESTAMP | - | Valid from |
| end_date | TIMESTAMP | - | Valid until |
| is_active | BOOLEAN | DEFAULT TRUE | Active status |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

### 2.16 SHIPPING_METHODS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| shipping_method_id | SERIAL | PRIMARY KEY | Unique shipping method identifier |
| name | VARCHAR(100) | NOT NULL | Method name |
| description | TEXT | - | Method description |
| base_cost | DECIMAL(10,2) | NOT NULL | Base shipping cost |
| estimated_days_min | INTEGER | - | Minimum delivery days |
| estimated_days_max | INTEGER | - | Maximum delivery days |
| is_active | BOOLEAN | DEFAULT TRUE | Active status |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

### 2.17 NOTIFICATIONS
| Attribute | Data Type | Constraints | Description |
|-----------|-----------|-------------|-------------|
| notification_id | SERIAL | PRIMARY KEY | Unique notification identifier |
| user_id | INTEGER | FOREIGN KEY | Reference to users |
| type | VARCHAR(50) | NOT NULL | Notification type |
| title | VARCHAR(255) | NOT NULL | Notification title |
| message | TEXT | - | Notification message |
| is_read | BOOLEAN | DEFAULT FALSE | Read status |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

---

## 3. Relationships and Cardinalities

| Relationship | Entity 1 | Entity 2 | Cardinality | Description |
|--------------|----------|----------|-------------|-------------|
| User_Address | Users | Addresses | 1:N | One user can have multiple addresses |
| User_Cart | Users | Shopping_Cart | 1:1 | One user has one shopping cart |
| Cart_Items | Shopping_Cart | Cart_Items | 1:N | One cart has multiple items |
| Product_Cart | Products | Cart_Items | 1:N | One product in many carts |
| Category_Product | Categories | Products | 1:N | One category has many products |
| Category_Self | Categories | Categories | 1:N | Hierarchical categories |
| Product_Image | Products | Product_Images | 1:N | One product has multiple images |
| User_Order | Users | Orders | 1:N | One user has multiple orders |
| Order_Items | Orders | Order_Items | 1:N | One order has multiple items |
| Product_OrderItem | Products | Order_Items | 1:N | One product in many order items |
| Order_Shipping | Orders | Addresses | N:1 | Multiple orders to one shipping address |
| Order_Billing | Orders | Addresses | N:1 | Multiple orders to one billing address |
| User_Payment_Method | Users | Payment_Methods | 1:N | One user has multiple payment methods |
| Order_Payment | Orders | Payments | 1:N | One order can have multiple payments |
| Payment_Method | Payments | Payment_Methods | N:1 | Multiple payments use one method |
| Product_Review | Products | Reviews | 1:N | One product has multiple reviews |
| User_Review | Users | Reviews | 1:N | One user can write multiple reviews |
| User_Wishlist | Users | Wishlists | 1:N | One user has multiple wishlists |
| Wishlist_Items | Wishlists | Wishlist_Items | 1:N | One wishlist has multiple items |
| Product_Wishlist | Products | Wishlist_Items | 1:N | One product in many wishlists |
| User_Notification | Users | Notifications | 1:N | One user has multiple notifications |

---

## 4. Constraints Summary

### Primary Keys
- All tables have auto-incrementing SERIAL primary keys
- Naming convention: `{table_name}_id`

### Foreign Keys
- All foreign keys use ON DELETE CASCADE or ON DELETE SET NULL
- Ensures referential integrity across all relationships

### Unique Constraints
- `users.email` - Ensures unique email addresses
- `coupons.code` - Ensures unique coupon codes
- `(cart_id, product_id)` - Prevents duplicate cart items
- `(wishlist_id, product_id)` - Prevents duplicate wishlist items

### Check Constraints
- `reviews.rating` - CHECK (rating >= 1 AND rating <= 5)

### Default Values
- Boolean fields default to FALSE
- Timestamps default to CURRENT_TIMESTAMP
- Status fields have meaningful defaults (e.g., 'pending')

---

## 5. Indexes for Performance

| Index Name | Table | Column(s) | Purpose |
|------------|-------|-----------|---------|
| idx_products_category | products | category_id | Fast category filtering |
| idx_products_brand | products | brand | Fast brand filtering |
| idx_orders_user | orders | user_id | Fast user order lookup |
| idx_orders_status | orders | order_status | Fast status filtering |
| idx_cart_items_cart | cart_items | cart_id | Fast cart retrieval |
| idx_reviews_product | reviews | product_id | Fast product reviews lookup |
| idx_addresses_user | addresses | user_id | Fast user address lookup |

---

## 6. Database Statistics

| Metric | Value |
|--------|-------|
| Total Tables | 17 |
| Total Relationships | 20 |
| Primary Keys | 17 |
| Foreign Keys | 23 |
| Indexes | 7 |
| Sample Categories | 10 |
| Sample Products | 12 |
| Shipping Methods | 4 |

---

*This ERD documentation is part of the Obsolyx DBMS Project submission.*
