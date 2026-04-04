# Obsolyx Database and SQL Handling Documentation (Controller-Level)

## Purpose
This document explains how data is handled across the project at SQL level, feature-by-feature, with direct controller line references so each query can be audited quickly.

## Conventions Used
- **Read path** = SELECT/aggregation/reporting queries.
- **Write path** = INSERT/UPDATE/DELETE transactions and integrity behavior.
- **Safety** = parameterized placeholders (`$1`, `$2`, ...) and transactions (`BEGIN/COMMIT/ROLLBACK`) where applicable.

---

## 1. Product Catalog Listing + Dynamic Filtering
**Controller:** backend/controllers/productController.js  
**Primary SQL entry:** line 248 (`pool.query(query, params)`)

### Feature behavior
- Accepts dynamic filters (`category`, `brand`, `minPrice`, `maxPrice`, `search`, `specs`, `in_stock`, `on_sale`, `rating_min`), sorting, and pagination.
- Builds SQL `WHERE` conditions at runtime while keeping values parameterized.
- Computes discounted `final_price` inline via `CASE`.
- Returns pagination metadata using `COUNT(*) OVER()`.

### SQL snippet (from same function)
```sql
SELECT 
  p.product_id,
  p.name,
  ...
  ROUND(CASE
    WHEN COALESCE(p.discount_percentage, 0) > 0
    THEN p.base_price * (1 - p.discount_percentage / 100)
    ELSE p.base_price
  END, 2) AS final_price,
  ...
  COUNT(*) OVER() AS total_count
FROM products p
LEFT JOIN categories c ON p.category_id = c.category_id
...
WHERE ${whereClause}
ORDER BY ${orderBy}
LIMIT $... OFFSET $...
```

### SQL handling details
- **Text search:** `to_tsvector(...) @@ plainto_tsquery(...)` with `ILIKE` fallback.
- **JSONB specs filter:** `p.specifications @> $n::jsonb` for key-value containment.
- **Rating filter:** correlated subquery for average rating threshold.
- **Sort abstraction:** SQL `ORDER BY` built from whitelist switch, not arbitrary user input.

### Reference lines
- Dynamic WHERE/params: ~44-138
- Dynamic ORDER BY: ~141-178
- Main query assembly: ~181-246
- Execution: line 248

---

## 2. Product Filter Facets (Sidebar Metadata)
**Controller:** backend/controllers/productController.js  
**Facet query block starts:** line 297

### Feature behavior
Returns category/brand/spec/rating/price facet metadata for frontend filtering UI.

### SQL snippets
```sql
SELECT p.brand AS name, COUNT(*) AS count
FROM products p
WHERE p.is_active = true ...
GROUP BY p.brand
```

```sql
SELECT 
  MIN(ROUND(CASE WHEN ... END, 2)) AS min,
  MAX(ROUND(CASE WHEN ... END, 2)) AS max
FROM products p
WHERE p.is_active = true ...
```

```sql
SELECT 
  spec.key,
  ARRAY_AGG(DISTINCT spec.value ORDER BY spec.value) AS values
FROM products p,
     jsonb_each_text(p.specifications) AS spec(key, value)
WHERE p.is_active = true ...
GROUP BY spec.key
```

### SQL handling details
- Uses **parallel queries** (`Promise.all`) to reduce latency.
- Uses `jsonb_each_text` to extract dynamic specification facets.
- Returns normalized arrays/objects for frontend rendering.

### Reference lines
- Facet query set: 297, 306, 315, 326, 338, 350

---

## 3. Product CRUD (Create/Update/Delete) with Transactional Image Handling
**Controller:** backend/controllers/productController.js

### Create product
- Transaction starts at line 527 (`BEGIN`)
- Product insert at line 530
- Image inserts at line 553
- Enriched return query at line 561
- `COMMIT` line 588 / `ROLLBACK` line 591

### SQL snippet
```sql
INSERT INTO products
  (name, description, brand, model, base_price, purchase_cost, discount_percentage,
   category_id, stock_quantity, specifications, is_active)
VALUES ($1, ... , $10::jsonb, true)
RETURNING *
```

### Update product
- Transaction starts line 631
- Existence check line 634
- Update line 645
- Image replacement/upsert lines 681, 683, 691, 696, 701
- `COMMIT` line 729 / `ROLLBACK` line 732

### Delete product
- Transaction starts line 760
- Dependency checks line 776
- Cascade cleanup lines 796-799
- Hard delete line 802 (or soft-disable path line 808)

### SQL handling details
- Uses explicit transactions to preserve consistency between `products` and `product_images`.
- Cleans dependent rows (`cart_items`, `wishlist_items`, `reviews`, images) before delete.
- Uses checks to prevent illegal deletes where business rules require retention.

---

## 4. Category Management (CRUD + Tree)
**Controller:** backend/controllers/categoryController.js

### SQL references
- List with parent join and product count: line 6
- Tree source query: line 24
- Get by ID: line 54
- Create: line 78
- Update: line 96
- Delete: line 117

### SQL snippet
```sql
SELECT c.*, c.name as category_name, p.name as parent_name,
       (SELECT COUNT(*) FROM products WHERE category_id = c.category_id) as product_count
FROM categories c
LEFT JOIN categories p ON c.parent_category_id = p.category_id
ORDER BY c.name
```

### SQL handling details
- Hierarchy retrieval is SQL + in-memory tree assembly.
- Full CRUD uses parameterized statements.

---

## 5. Cart Management
**Controller:** backend/controllers/cartController.js

### SQL references
- Get/create cart: lines 9, 15
- Fetch cart items with product join: line 24
- Validate product: line 64
- Add/increment item: lines 96, 105, 113
- Update quantity: line 146
- Remove item: line 166
- Clear cart: lines 186, 192

### SQL snippet
```sql
INSERT INTO cart_items (cart_id, product_id, quantity)
VALUES ($1, $2, $3) RETURNING *
```

### SQL handling details
- Ensures cart exists before item operations.
- Supports upsert-like behavior by checking existing row and updating quantity.
- Keeps cart `updated_at` synchronized after writes.

---

## 6. Wishlist Management (including Move-to-Cart Transaction)
**Controller:** backend/controllers/wishlistController.js

### SQL references
- Get/create wishlist: lines 9, 15
- Full item listing with computed fields: line 24
- Add with conflict guard: line 126
- Remove item: line 160
- Toggle logic checks/inserts/deletes: lines 212, 220, 235
- Move-to-cart transaction: lines 271-330

### SQL snippet
```sql
INSERT INTO wishlist_items (wishlist_id, product_id)
VALUES ($1, $2)
ON CONFLICT (wishlist_id, product_id) DO NOTHING
RETURNING wishlist_item_id, product_id, added_at
```

### SQL handling details
- Uses unique constraint as idempotency guard.
- Transactional move-to-cart ensures atomic transfer from wishlist to cart.

---

## 7. Address CRUD + Default Address Consistency
**Controller:** backend/controllers/addressController.js

### SQL references
- List addresses: line 8
- Unset existing defaults: line 32
- Insert address: line 38
- Lookup current owner: line 57
- Update default reset: line 68
- Update address by COALESCE: line 74
- Delete: line 100

### SQL snippet
```sql
UPDATE addresses SET is_default = false WHERE user_id = $1
```

### SQL handling details
- Preserves one-default semantics by resetting other rows before setting new default.
- `COALESCE` updates allow partial payload updates.

---

## 8. User Authentication, Profile, Password Lifecycle
**Controller:** backend/controllers/userController.js

### SQL references
- Resolve role IDs: lines 49, 56, 64, 72
- Register user uniqueness + insert: lines 85, 101
- Login with role join: line 146
- Profile fetch: line 221
- Profile update: line 250
- Password verify/update: lines 291, 310

### SQL snippet
```sql
UPDATE users 
SET first_name = COALESCE($1, first_name),
    last_name = COALESCE($2, last_name),
    phone = COALESCE($3, phone),
    profile_image = COALESCE($4, profile_image),
    updated_at = CURRENT_TIMESTAMP
WHERE user_id = $5
RETURNING user_id, first_name, last_name, email, phone, profile_image
```

### SQL handling details
- Registration/login are SQL-backed with bcrypt and JWT layered above.
- Role resolution uses lookup + conflict-safe role creation.

---

## 9. OAuth Account Linking (Google/Facebook)
**Controller:** backend/controllers/oauthController.js

### SQL references
- Existing user lookup by email: lines 62, 145
- Link provider IDs: lines 74, 157
- Create new OAuth user: lines 84, 167
- Reload joined user role: lines 90, 173

### SQL snippet
```sql
UPDATE users SET google_id = $1, profile_image = COALESCE(profile_image, $2), updated_at = NOW()
WHERE user_id = $3
```

### SQL handling details
- Uses email as primary identity join point.
- Supports account linking for existing local accounts.

---

## 10. Order Management + Delivery Workflow
**Controller:** backend/controllers/orderController.js

### SQL references
- Create order through DB procedure: line 26 (`CALL process_order(...)`)
- Post-create order fetch with joins/json aggregate: line 33
- Unit-cost snapshot fallback update: line 70
- Get single order with deep joins and aggregates: line 142
- User order history: line 235
- Admin order list: line 297
- Status update + enriched fetch: lines 370, 376
- User cancel transaction: lines 446, 449, 475, 481, 486
- Delivery assignment and state transitions: 698, 741, 786, 802, 859

### SQL snippet
```sql
CALL process_order($1, $2, $3, $4, NULL, NULL, NULL)
```

```sql
UPDATE order_items oi
SET unit_cost_at_purchase = p.purchase_cost
FROM products p
WHERE oi.product_id = p.product_id
  AND oi.order_id = $1
  AND oi.unit_cost_at_purchase IS NULL
```

### SQL handling details
- Blends stored procedure + controller-side corrective update.
- Heavy read queries use joins, CASE labels, JSON aggregation, and subqueries.
- Multiple transactions for cancellation/assignment preserve consistency.

---

## 11. Return and Replacement Lifecycle (Buyer/Admin/Delivery)
**Controller:** backend/controllers/returnController.js

### SQL references
- Create return transaction: lines 44-179
- Open return guard query: line 74
- Return item inserts: line 171
- Return details fetch: lines 217, 234
- Admin queue/report views: lines 283, 323
- Assign return to delivery: lines 423, 439, 459
- Pickup/complete transitions: lines 565, 602
- Replacement delivery + customer confirm: lines 649, 706+
- Admin resolution transaction (refund/replacement): lines 706-910

### SQL snippet
```sql
INSERT INTO returns (
  order_id, requested_by, return_reason, customer_message, return_status, admin_action
)
VALUES ($1, $2, $3, $4, 'requested', 'pending')
RETURNING *
```

```sql
UPDATE returns
SET return_status = 'replacement_pending_assignment',
    admin_action = 'replace_product',
    ...
WHERE return_id = $4
```

### SQL handling details
- Uses strict transaction boundaries for return creation and admin resolution.
- Prevents duplicates using open-status existence checks.
- Handles refund fallback if replacement stock is unavailable.

---

## 12. Payment Handling (Internal + Stripe Webhook)
**Controller:** backend/controllers/paymentController.js

### SQL references
- Webhook status updates: lines 65, 70, 80
- Create payment row: line 101
- Get by order: line 118
- Dynamic status update query: line 150

### SQL snippet
```sql
UPDATE payments SET payment_status = 'completed', paid_at = CURRENT_TIMESTAMP,
transaction_reference = $1 WHERE order_id = $2
```

### SQL handling details
- Stripe event acts as source-of-truth for status transition.
- Dynamic query assembly in update endpoint keeps optional fields flexible.

---

## 13. Inventory Tracking
**Controller:** backend/controllers/inventoryController.js

### SQL references
- Product inventory fetch: line 8
- Admin list with join: line 22
- Upsert inventory: line 42
- Low-stock report: line 61

### SQL snippet
```sql
INSERT INTO inventory (product_id, stock_quantity, warehouse_location)
VALUES ($1, $2, $3)
ON CONFLICT (product_id)
DO UPDATE SET stock_quantity = $2, warehouse_location = $3, last_updated = CURRENT_TIMESTAMP
RETURNING *
```

---

## 14. Review System (Eligibility, Insert, Images, Aggregation)
**Controller:** backend/controllers/reviewController.js

### SQL references
- Schema capability detection: lines 10, 18
- Product reviews listing + pagination: line 91
- Review aggregates: line 117
- User review history: line 172
- Eligible products query: line 213
- Existing review check: line 271
- Purchase verification: line 279
- Transactional review insert + image inserts: lines 294, 319, 329

### SQL snippet
```sql
SELECT oi.order_item_id
FROM order_items oi
JOIN orders o ON oi.order_id = o.order_id
WHERE o.user_id = $1
  AND oi.product_id = $2
  AND o.order_status IN ('delivered', 'completed')
ORDER BY o.created_at DESC
LIMIT 1
```

### SQL handling details
- Enforces business constraints at SQL query stage (purchase verification).
- Optional `review_images` path supported conditionally via schema introspection.

---

## 15. Shipment Management
**Controller:** backend/controllers/shipmentController.js

### SQL references
- Create shipment: line 8
- Fetch by order: line 25
- Update status/details: line 42
- Tracking lookup join: line 67

### SQL snippet
```sql
UPDATE shipments 
SET shipment_status = COALESCE($1, shipment_status),
    tracking_number = COALESCE($2, tracking_number),
    estimated_arrival = COALESCE($3, estimated_arrival),
    updated_at = CURRENT_TIMESTAMP
WHERE shipment_id = $4 RETURNING *
```

---

## 16. Notification Feed
**Controller:** backend/controllers/notificationController.js

### SQL references
- Fetch latest + unread count in parallel: lines 9, 17
- Mark single read: line 39
- Mark all read: line 61

### SQL handling details
- Uses separate count query to avoid deriving unread totals in app memory.

---

## 17. Admin Invite and Team Role Management
**Controller:** backend/controllers/adminInviteController.js

### SQL references
- Role resolution and fallback: lines 15, 23, 31, 46, 57, 67
- Send invite checks and insert: lines 110, 125, 132, 144
- Validate token join roles: line 197
- Accept invite transaction and user upgrade/create: lines 245, 265, 270, 277, 287, 297, 302
- List invites/team: lines 344, 366
- Revoke invite: line 396
- Change user role: lines 432, 448

### SQL snippet
```sql
INSERT INTO admin_invites (email, invite_token, role_id, invited_by, expires_at)
VALUES ($1, $2, $3, $4, $5)
```

### SQL handling details
- Invite tokens are stored hashed (token security).
- Accept flow is transactional to avoid half-applied role/account states.

---

## 18. Admin Analytics and Reporting SQL
**Controller:** backend/controllers/adminAnalyticsController.js

### SQL references
- Summary bundle queries: lines 8, 46, 74, 97, 121
- Top sold trend by month/year: line 205
- Category monthly trend: lines 250, 257
- Monthly profit trend with day series: line 315
- Per-day product profitability: line 392

### SQL snippet
```sql
WITH day_series AS (
  SELECT generate_series(
    make_date($2, $1, 1),
    (make_date($2, $1, 1) + interval '1 month - 1 day')::date,
    interval '1 day'
  )::date AS day_date
),
order_profit AS (
  SELECT o.order_id, o.created_at::date AS order_day, ...
)
SELECT ds.day_date, ...
FROM day_series ds
LEFT JOIN order_profit op ON op.order_day = ds.day_date
GROUP BY ds.day_date
ORDER BY ds.day_date ASC
```

### SQL handling details
- Uses CTEs, filtered aggregates, and generated time series for robust chart data.
- Profit computation uses snapshot `unit_cost_at_purchase` with `products.purchase_cost` fallback.

---

## 19. Specification API
**Controller:** backend/controllers/specificationController.js

### SQL references
- Product JSONB spec fetch: line 19
- Upsert into `product_specifications`: line 40
- New spec type insert: line 58

### SQL snippet
```sql
SELECT specifications
FROM products
WHERE product_id = $1
```

### SQL handling details
- Supports both JSONB-based specs in `products` and relational `product_specifications` table operations.

---

## SQL/DB Design Patterns Used Across the Project
1. **Parameterized SQL everywhere** (`$1`, `$2`) for injection safety.
2. **Explicit transactions** for multi-step writes (`BEGIN/COMMIT/ROLLBACK`) in product, order, wishlist transfer, invite acceptance, and return resolution flows.
3. **JSON/JSONB usage** for dynamic structures (`specifications`, aggregated item payloads).
4. **Analytical SQL constructs** (`WITH`, `FILTER`, `COUNT(*) OVER()`, `json_agg`, `CASE`, `COALESCE`).
5. **Business rule enforcement in SQL** (ownership checks, status guards, existence checks, stock checks).

---

## Quick Controller Index
- Products: backend/controllers/productController.js
- Categories: backend/controllers/categoryController.js
- Cart: backend/controllers/cartController.js
- Wishlist: backend/controllers/wishlistController.js
- Addresses: backend/controllers/addressController.js
- Users/Auth/Profile: backend/controllers/userController.js
- OAuth: backend/controllers/oauthController.js
- Orders/Delivery: backend/controllers/orderController.js
- Returns: backend/controllers/returnController.js
- Payments: backend/controllers/paymentController.js
- Reviews: backend/controllers/reviewController.js
- Shipments: backend/controllers/shipmentController.js
- Inventory: backend/controllers/inventoryController.js
- Notifications: backend/controllers/notificationController.js
- Admin Analytics: backend/controllers/adminAnalyticsController.js
- Admin Invites/Team: backend/controllers/adminInviteController.js
- Specifications: backend/controllers/specificationController.js
