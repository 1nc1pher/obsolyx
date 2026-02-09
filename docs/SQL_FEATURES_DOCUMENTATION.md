# Advanced SQL & PL/SQL Features - Implementation Summary

## Project: Obsolyx E-Commerce Platform
**Date:** February 9, 2026

---

## 📚 **TOPICS COVERED**

### ✅ **1. BASIC SQL**
- `SELECT` statements with filtering
- `INSERT` operations for orders, products, cart items
- `UPDATE` operations for stock, order status, product details
- `DELETE` operations for cart clearing, category management
- `WHERE` clauses with multiple conditions
- `ORDER BY` sorting (ASC/DESC)
- `LIMIT` and `OFFSET` for pagination
- `GROUP BY` for aggregation
- Aggregate functions: `COUNT()`, `SUM()`, `AVG()`, `MAX()`, `MIN()`

### ✅ **2. ADVANCED SQL**

#### **JOINs** (Multiple Types)
- **INNER JOIN:** Orders with users and products
- **LEFT JOIN:** Products with categories, reviews, images
- **Multiple JOINs:** Orders with users + addresses + payments + order items
- **JOIN with subqueries:** Review aggregation, image selection

**Example Locations:**
- `orderController.js`: Lines 20-60 (getOrderById with 5+ joins)
- `productController.js`: Lines 10-70 (getAllProducts with multiple left joins)

#### **Subqueries**
- **SELECT subqueries:** Getting primary images, counting sales
- **WHERE subqueries:** Filter by average stock
- **FROM subqueries:** Review aggregation, image selection
- **Correlated subqueries:** Product-specific review stats

**Example Locations:**
- `productController.js`: Lines 38-45 (image subquery), Lines 49-57 (sales subquery)
- `orderController.js`: Lines 109-116 (savings subquery)

#### **SET Operations**
- **UNION ALL:** Category performance comparison (revenue + product count)

**Location:** `plsql_enhancements.sql` - Lines 630-652

#### **CASE Statements** (Extensive Use)
- **Order priority classification:** Based on total_amount
- **Stock status:** Out of stock / Low stock / In stock / Available
- **Product popularity:** Based on review count
- **Deal classification:** Hot Deal / Great Deal / On Sale / Regular
- **Order lifecycle stage:** In Progress / Completed / Cancelled
- **Status transitions validation:** Valid next status based on current

**Example Locations:**
- `orderController.js`: Lines 23-28, 91-98, 207-216
- `productController.js`: Lines 16-20, 23-28, 33-38, 153-158
- `plsql_enhancements.sql`: Lines 30-36, 60-65, 236-242

### ✅ **3. PL/SQL FEATURES**

#### **Functions** (4 Created)

1. **`calculate_discounted_price()`**
   - **Purpose:** Calculate final price after discount
   - **Features:** Exception handling, CASE statement
   - **Location:** `plsql_enhancements.sql` Lines 10-40

2. **`get_stock_status()`**
   - **Purpose:** Get human-readable stock status
   - **Features:** CASE statement, exception handling (NO_DATA_FOUND)
   - **Location:** `plsql_enhancements.sql` Lines 42-72

3. **`calculate_order_totals()`**
   - **Purpose:** Calculate shipping, tax, and total
   - **Features:** Conditional logic, RETURN TABLE
   - **Location:** `plsql_enhancements.sql` Lines 74-100

4. **`validate_coupon()`**
   - **Purpose:** Validate coupon with multiple conditions
   - **Features:** Multiple IF/ELSIF conditions, CASE, RETURN TABLE
   - **Location:** `plsql_enhancements.sql` Lines 102-160

**Usage in Controllers:**
- `productController.js`: Lines 14, 16, 82, 84, 133 (calling calculate_discounted_price and get_stock_status)
- `orderController.js`: Line 54 (calling get_stock_status)

#### **Stored Procedures** (3 Created)

1. **`process_order()`**
   - **Purpose:** Complete order processing with transaction
   - **Features:**
     - Exception handling with RAISE EXCEPTION
     - FOR loop through cart items
     - Conditional validation (IF...THEN...ELSIF)
     - Transaction management
     - Calls PL/SQL functions
   - **Location:** `plsql_enhancements.sql` Lines 166-280
   - **Used in:** `orderController.js` Line 13 (CALL process_order)

2. **`update_order_status()`**
   - **Purpose:** Update order status with validation
   - **Features:**
     - Status transition validation with CASE
     - OUT parameters
     - Exception handling
   - **Location:** ` plsql_enhancements.sql` Lines 282-325
   - **Used in:** `orderController.js` Lines 263-272

3. **`generate_sales_report()`**
   - **Purpose:** Generate sales analytics
   - **Features:**
     - FOR loop through query results
     - Complex JOINs and aggregations
     - RAISE NOTICE for output
     - GROUP BY with multiple columns
   - **Location:** `plsql_enhancements.sql` Lines 327-387

#### **Triggers** (5 Created)

1. **`trg_log_product_update`**
   - **Event:** BEFORE UPDATE on products
   - **Purpose:** Log price changes
   - **Features:** IF condition, RAISE NOTICE
   - **Location:** `plsql_enhancements.sql` Lines 393-408

2. **`trg_check_stock_quantity`**
   - **Event:** BEFORE INSERT OR UPDATE on products
   - **Purpose:** Prevent negative stock, warn low stock
   - **Features:** IF conditions, RAISE EXCEPTION, RAISE NOTICE
   - **Location:** `plsql_enhancements.sql` Lines 410-427

3. **`trg_handle_order_update`**
   - **Event:** BEFORE UPDATE on orders
   - **Purpose:** Log status changes, update payment
   - **Features:** IF conditions, automatic payment update
   - **Location:** `plsql_enhancements.sql` Lines 429-452

4. **`trg_restore_stock_on_cancel`**
   - **Event:** AFTER UPDATE on orders (when cancelled)
   - **Purpose:** Restore product stock
   - **Features:** FOR loop, WHEN condition, RAISE NOTICE
   - **Location:** `plsql_enhancements.sql` Lines 454-480

5. **`trg_validate_cart_item`**
   - **Event:** BEFORE INSERT OR UPDATE on cart_items
   - **Purpose:** Validate quantity against stock
   - **Features:** Multiple IF conditions, RAISE EXCEPTION
   - **Location:** `plsql_enhancements.sql` Lines 482-507

#### **Exception Handling** (Throughout)
- `EXCEPTION WHEN OTHERS THEN`
- `EXCEPTION WHEN NO_DATA_FOUND THEN`
- `RAISE EXCEPTION` with dynamic messages
- `RAISE NOTICE` for logging
- Try-catch blocks in procedures

**Locations:** Every function and procedure includes exception handling

#### **Loops**
- **FOR loop with query:** `process_order()` - Lines 204-250
- **FOR loop with cursor:**  `generate_sales_report()` - Lines 360-376
- **FOR loop in trigger:** `trg_restore_stock_on_cancel()` - Lines 464-473

#### **Conditionals**
- **IF...THEN...ELSIF...ELSE:** Throughout all functions
- **CASE...WHEN...THEN...END:** In 15+ locations
- **Boolean expressions:** Stock validation, coupon validation

**Comprehensive Examples:**
- `validate_coupon()` - Lines 130-150 (5-level IF/ELSIF chain)
- `update_order_status()` - Lines 298-307 (CASE for valid transitions)

### ✅ **4. VIEWS** (4 Created)

1. **`v_product_catalog`**
   - **Features:** LEFT JOINs, CASE statements, PL/SQL function calls, subqueries
   - **Location:** `plsql_enhancements.sql` Lines 513-540

2. **`v_order_summary`**
   - **Features:** Multiple JOINs, CASE, string concatenation, aggregates
   - **Location:** `plsql_enhancements.sql` Lines 542-577

3. **`v_top_selling_products`**
   - **Features:** JOINs, aggregates, HAVING clause, filtering
   - **Location:** `plsql_enhancements.sql` Lines 579-598

4. **`v_customer_statistics`**
   - **Features:** LEFT JOIN, CASE for segmentation, aggregates
   - **Location:** `plsql_enhancements.sql` Lines 600-620

---

## 🎯 **KEY IMPLEMENTATION HIGHLIGHTS**

### **Order Processing Flow** (Demonstrates All Topics)
1. Call PL/SQL stored procedure `process_order()`
2. Procedure uses:
   - FOR loops to iterate cart items
   - IF conditions for validation
   - Exception handling for errors
   - PL/SQL functions (calculate_discounted_price, validate_coupon)
   - Transaction management (BEGIN...COMMIT...ROLLBACK)
3. Triggers automatically:
   - Validate cart item quantities
   - Update product stock
   - Log order status changes
4. Query result uses:
   - Multiple JOINs (5+ tables)
   - CASE statements for classification
   - Subqueries for aggregates
   - JSON aggregation for items

**Location:** `orderController.js` - `createOrderFromCart()` function

### **Product Display** (Advanced SQL Showcase)
- Uses PL/SQL functions for price and stock status
- Multiple CASE statements for classification
- Subqueries for images, reviews, sales count
- LEFT JOINs with categories and reviews
- Sorting with calculated fields

**Location:** `productController.js` - `getAllProducts()` and `getProductById()`

---

## 📁 **FILES MODIFIED/CREATED**

### **Created:**
1. `backend/database/plsql_enhancements.sql` - All PL/SQL code
2. `backend/scripts/installPlsqlEnhancements.js` - Installation script
3. `backend/scripts/fixDuplicateCategories.js` - Data cleanup

### **Enhanced:**
1. `backend/controllers/orderController.js` - Uses procedures, advanced SQL
2. `backend/controllers/productController.js` - Uses functions, CASE, subqueries

---

## 🔍 **VERIFICATION CHECKLIST**

- ✅ **Basic SQL:** SELECT, INSERT, UPDATE, DELETE used throughout
- ✅ **JOINs:** INNER, LEFT, multiple-table joins implemented
- ✅ **Subqueries:** SELECT, WHERE, FROM, correlated subqueries present
- ✅ **SET Operations:** UNION ALL in category comparison function
- ✅ **CASE Statements:** 20+ instances across all files
- ✅ **Functions:** 4 PL/SQL functions created and used
- ✅ **Procedures:** 3 stored procedures created and called
- ✅ **Triggers:** 5 triggers for automation and validation
- ✅ **Exception Handling:** Present in all PL/SQL code
- ✅ **Loops:** FOR loops in procedures and triggers
- ✅ **Conditionals:** IF/ELSIF/ELSE throughout PL/SQL code
- ✅ **Views:** 4 views with advanced features

---

## 🚀 **TESTING RECOMMENDATIONS**

1. **Test Order Creation:** Calls stored procedure, triggers fire
2. **Test Product Listing:** Uses functions and CASE statements
3. **Test Order Status Update:** Uses procedure with validation
4. **Test Stock Validation:** Trigger prevents invalid quantities
5. **Test Order Cancellation:** Trigger restores stock automatically

---

## 📊 **STATISTICS**

- **Total PL/SQL Functions:** 4
- **Total Stored Procedures:** 3
- **Total Triggers:** 5
- **Total Views:** 4
- **Total CASE Statements:** 25+
- **Total Subqueries:** 30+
- **Total JOINs:** 50+
- **Lines of PL/SQL Code:** 700+
- **Exception Handlers:** 12+
- **FOR Loops:** 5+
- **IF Conditionals:** 30+

---

## ✅ **CONCLUSION**

The project now comprehensively demonstrates all required SQL topics:
- **Basic SQL:** Used in every database operation
- **Advanced SQL:** JOINs, subqueries, SET operations, CASE statements throughout
- **PL/SQL:** Functions, procedures, triggers, exception handling, loops, conditionals

All features maintain the original logic and structure while showcasing database concepts required for your DBMS class.

