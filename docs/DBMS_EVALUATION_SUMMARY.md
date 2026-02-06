# OBSOLYX - DBMS Project Evaluation Submission
## 40% Milestone - Database Readiness

**Project:** Obsolyx - PC Parts E-Commerce Platform  
**Database:** PostgreSQL 18  
**Application:** Node.js (Express.js) + React  
**Date:** January 30, 2026  

---

## ✅ Evaluation Checklist

| # | Requirement | Status | Evidence |
|---|-------------|--------|----------|
| 1 | ERD with entities, attributes, relationships, cardinalities | ✅ Complete | [ERD_DOCUMENTATION.md](docs/ERD_DOCUMENTATION.md) |
| 2 | Database schema with tables, columns, PKs, FKs, constraints | ✅ Complete | [SCHEMA_DOCUMENTATION.md](docs/SCHEMA_DOCUMENTATION.md) + [schema.sql](backend/database/schema.sql) |
| 3 | Database connection from application code | ✅ Verified | [dbConnectionDemo.js](backend/scripts/dbConnectionDemo.js) |

---

## 1. Entity Relationship Diagram (ERD)

### Summary
- **Total Entities:** 17
- **Total Relationships:** 20+
- **Cardinalities:** 1:1, 1:N, N:M (via junction tables)

### Core Entities

```
USERS ─────┬───────► ADDRESSES (1:N)
           ├───────► SHOPPING_CART (1:1) ──► CART_ITEMS (1:N)
           ├───────► ORDERS (1:N) ──────────► ORDER_ITEMS (1:N)
           ├───────► WISHLISTS (1:N) ───────► WISHLIST_ITEMS (1:N)
           ├───────► PAYMENT_METHODS (1:N)
           ├───────► REVIEWS (1:N)
           └───────► NOTIFICATIONS (1:N)

CATEGORIES ──► PRODUCTS (1:N) ──► PRODUCT_IMAGES (1:N)
     ↑                    │
     └────────────────────┘ (Self-referencing for hierarchy)

ORDERS ──────► PAYMENTS (1:N) ──► PAYMENT_METHODS (N:1)
```

### Full ERD Document
📄 See: [docs/ERD_DOCUMENTATION.md](docs/ERD_DOCUMENTATION.md)

---

## 2. Database Schema Implementation

### Tables Created (17 Total)

| # | Table | Columns | Primary Key | Foreign Keys | Key Constraints |
|---|-------|---------|-------------|--------------|-----------------|
| 1 | users | 14 | user_id | - | email UNIQUE |
| 2 | categories | 6 | category_id | parent_category_id | Self-referencing |
| 3 | products | 13 | product_id | category_id | base_price NOT NULL |
| 4 | product_images | 6 | image_id | product_id | ON DELETE CASCADE |
| 5 | addresses | 12 | address_id | user_id | ON DELETE CASCADE |
| 6 | shopping_cart | 4 | cart_id | user_id | ON DELETE CASCADE |
| 7 | cart_items | 5 | cart_item_id | cart_id, product_id | UNIQUE(cart_id, product_id) |
| 8 | orders | 13 | order_id | user_id, shipping_addr, billing_addr | Multiple FKs |
| 9 | order_items | 8 | order_item_id | order_id, product_id | ON DELETE CASCADE |
| 10 | payment_methods | 9 | payment_method_id | user_id | ON DELETE CASCADE |
| 11 | payments | 7 | payment_id | order_id, payment_method_id | ON DELETE CASCADE |
| 12 | reviews | 10 | review_id | product_id, user_id | CHECK (rating 1-5) |
| 13 | wishlists | 5 | wishlist_id | user_id | ON DELETE CASCADE |
| 14 | wishlist_items | 4 | wishlist_item_id | wishlist_id, product_id | UNIQUE constraint |
| 15 | coupons | 12 | coupon_id | - | code UNIQUE |
| 16 | shipping_methods | 8 | shipping_method_id | - | base_cost NOT NULL |
| 17 | notifications | 7 | notification_id | user_id | ON DELETE CASCADE |

### Constraint Summary
- **Primary Keys:** 17 (all tables)
- **Foreign Keys:** 23
- **Unique Constraints:** 4
- **Check Constraints:** 1 (reviews.rating)
- **NOT NULL Constraints:** 35+
- **Default Values:** 40+
- **Indexes:** 7 (for performance)

### Schema File
📄 See: [backend/database/schema.sql](backend/database/schema.sql)

---

## 3. Database Connection Demonstration

### Connection Configuration
```javascript
// backend/config/database.js
import pkg from 'pg'
const { Pool } = pkg

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'obsolyx',
  password: '1234',
  port: 5432
})
```

### Operations Demonstrated

| Operation | SQL Type | Status | Description |
|-----------|----------|--------|-------------|
| Connection Test | - | ✅ PASSED | Connected to PostgreSQL 18.1 |
| List Tables | SELECT | ✅ PASSED | Retrieved 17 tables |
| Get Categories | SELECT | ✅ PASSED | Retrieved 10 categories |
| Products with JOIN | SELECT + JOIN | ✅ PASSED | Retrieved products with category info |
| Create User | INSERT | ✅ PASSED | Inserted new user record |
| Update User | UPDATE | ✅ PASSED | Updated user phone number |
| Aggregate Query | COUNT, SUM, AVG | ✅ PASSED | Database statistics retrieved |
| Complex JOIN | Multi-table JOIN | ✅ PASSED | Products with images and categories |
| Transaction | BEGIN, COMMIT | ✅ PASSED | Atomic operations completed |
| Delete User | DELETE | ✅ PASSED | Removed test user |

### Demo Script
📄 See: [backend/scripts/dbConnectionDemo.js](backend/scripts/dbConnectionDemo.js)

### How to Run the Demo
```powershell
Set-Location "c:\Users\HP\Desktop\Obsolyx\backend"
node scripts/dbConnectionDemo.js
```

### Sample Output
```
╔════════════════════════════════════════════════════════════╗
║     OBSOLYX DATABASE CONNECTION DEMONSTRATION              ║
╚════════════════════════════════════════════════════════════╝

📡 TEST 1: DATABASE CONNECTION
✅ DATABASE CONNECTION SUCCESSFUL!
   Database: obsolyx
   PostgreSQL Version: PostgreSQL 18.1 on x86_64-windows

📋 TEST 2: SELECT OPERATION - List All Tables
✅ Found 17 tables in the database

🛒 TEST 4: JOIN OPERATION - Products with Categories
✅ Retrieved 10 products with category info:
   [1] AMD Ryzen 9 7950X - $549.99 - Processors

👤 TEST 5: INSERT OPERATION - Create Test User
✅ INSERT SUCCESSFUL - New user created

╔════════════════════════════════════════════════════════════╗
║            ALL DATABASE TESTS PASSED SUCCESSFULLY!         ║
║  ✅ Database Connection     - VERIFIED                     ║
║  ✅ SELECT Operations       - WORKING                      ║
║  ✅ INSERT Operations       - WORKING                      ║
║  ✅ UPDATE Operations       - WORKING                      ║
║  ✅ DELETE Operations       - WORKING                      ║
║  ✅ JOIN Operations         - WORKING                      ║
╚════════════════════════════════════════════════════════════╝
```

---

## 4. Sample Data Seeded

### Categories (10 records)
1. Processors
2. Graphics Cards
3. Memory (RAM)
4. Storage (SSDs, HDDs)
5. Motherboards
6. Power Supplies
7. Cases
8. Cooling
9. Peripherals
10. Monitors

### Products (12 records)
- AMD Ryzen 9 7950X ($549.99)
- Intel Core i9-14900K ($589.99)
- NVIDIA GeForce RTX 4090 ($1,599.99)
- AMD Radeon RX 7900 XTX ($999.99)
- Corsair Vengeance DDR5 32GB ($139.99)
- Samsung 990 Pro 2TB ($179.99)
- ASUS ROG Maximus Z790 Hero ($629.99)
- Corsair RM1000x ($189.99)
- NZXT H7 Flow ($129.99)
- Noctua NH-D15 ($109.99)
- ASUS ROG Swift PG27AQN ($899.99)
- Logitech G Pro X Superlight ($159.99)

### Shipping Methods (4 records)
- Standard Shipping ($9.99, 5-7 days)
- Express Shipping ($19.99, 2-3 days)
- Next Day Delivery ($29.99, 1 day)
- Free Shipping ($0.00, 7-10 days)

---

## 5. Project Structure

```
Obsolyx/
├── docs/
│   ├── ERD_DOCUMENTATION.md          # ERD with all details
│   ├── SCHEMA_DOCUMENTATION.md       # Schema documentation
│   └── DBMS_EVALUATION_SUMMARY.md    # This file
├── backend/
│   ├── config/
│   │   └── database.js               # PostgreSQL connection
│   ├── database/
│   │   └── schema.sql                # Full schema with constraints
│   ├── scripts/
│   │   └── dbConnectionDemo.js       # Connection demonstration
│   ├── controllers/                  # API controllers
│   ├── routes/                       # API routes
│   └── server.js                     # Express server
└── frontend/
    └── src/                          # React application
```

---

## 6. Technologies Used

| Component | Technology | Version |
|-----------|------------|---------|
| Database | PostgreSQL | 18.1 |
| Backend | Node.js + Express.js | 20.x |
| Frontend | React + Vite | 18.x |
| DB Library | node-postgres (pg) | Latest |

---

## Summary

This submission demonstrates:

1. ✅ **Complete ERD** with 17 entities, all attributes, 20+ relationships, and proper cardinalities

2. ✅ **Implemented Schema** with all tables, columns, appropriate data types, primary keys, foreign keys, unique constraints, check constraints, and default values

3. ✅ **Working Database Connection** demonstrated through a comprehensive script that performs SELECT, INSERT, UPDATE, DELETE, JOIN operations, aggregate functions, and transactions

The database is fully ready for the application development phase.

---

*Submitted for DBMS Project 40% Evaluation - January 30, 2026*
