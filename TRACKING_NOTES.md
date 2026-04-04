# Obsolyx Project Tracking Notes
**Last Updated:** March 21, 2026

---

## ✅ LATEST SESSION UPDATE: March 21, 2026 (Delivery/Return Workflow + UI Policy Updates)

### Completed in this latest work window
- ✅ Implemented order delivery lifecycle upgrades:
  - unique order tracking usage across buyer/admin/delivery flows
  - delivery person marks delivered, then buyer confirmation checkpoint
  - delivery earnings aligned with delivery fee and commission logic
- ✅ Added return and notification workflow:
  - buyer can submit return request with message for admin
  - admin can resolve with replacement or cancel-delivery action
  - role-aware notifications wired for buyer/admin/delivery users
- ✅ Enforced refund path for no-stock cancellation scenario:
  - when admin resolves return by canceling delivery, payment status is set to `refunded`
  - buyer receives explicit refund-related notification text
- ✅ Expanded navbar notification UX:
  - bell icon with unread badge
  - dropdown with recent notifications
  - mark one / mark all as read
- ✅ Removed wishlist from buyer-facing product and navigation flows:
  - removed wishlist access points from navbar, dashboard/profile tabs, product card/detail, and route/provider wiring
- ✅ Applied role-based navbar/menu policies:
  - admin no longer sees My Orders option in account popup
  - admin no longer sees Track Order shortcut
  - notification/cart ordering adjusted per UI request
- ✅ Buyer dashboard cleanup completed:
  - removed left sidebar My Orders shortcut
  - removed buyer overview sections for Notifications and Top Deals
- ✅ Help Center policy update completed:
  - Help Center is FAQ-only (no send-message form)
  - top-right Help Center link shown only to buyer users
  - footer customer-service help links now buyer-only

### Current known status
- Core buyer/admin/delivery flows are working with latest business-rule constraints applied.
- Static diagnostics on edited frontend/backend files show no current compile/lint errors from these changes.

### Suggested next session focus
- 🟡 Run an end-to-end role QA pass (buyer, admin, delivery) on live UI flows after recent policy changes.
- 🟡 Remove any now-unused wishlist code/assets/services for full codebase cleanup.

---

## ✅ PREVIOUS SESSION UPDATE: March 21, 2026 (Stability + Coupon Refactor In Progress)

### Completed in this session
- ✅ Replaced admin coupon browser prompts with an in-app coupon modal UI.
- ✅ Added and then removed standalone My Coupons navigation/page per updated requirement.
- ✅ Refactored coupon system to product-based coupons (admin sets discount by product; no user-entered secret code flow).
- ✅ Implemented instant unlock checks from cart quantity threshold (3+ units of coupon-linked product).
- ✅ Added unlock messaging in cart/checkout flow and on order success path.
- ✅ Removed legacy cart coupon-code entry UX (`SAVE10`) to avoid conflicting behavior.
- ✅ Updated admin coupon table display to use buyer-facing effective price logic (supports product sale display with strike-through base price).
- ✅ Improved coupon-product matching reliability:
  - deterministic coupon selection per product
  - safer assignment lookup for users
  - checkout shows only coupons applicable to products currently in cart

### Current known status
- Core store flows are stable (products/cart/checkout/orders/invoice/admin analytics).
- Coupon refactor is functional but still under active tuning based on user-side validation.

### Work intentionally paused for tomorrow
- 🟡 Final coupon behavior verification and any remaining edge-case fixes are deferred to next session.
- 🟡 Next session target: finish and lock coupon flow exactly to business rule with final QA pass.

---

## 📋 Project Overview
**Obsolyx** - E-commerce platform for PC parts (Alibaba-style design)
- **Frontend:** React + Vite (Port 3000)
- **Backend:** Express.js (Port 5000)
- **Database:** PostgreSQL 18 (Password: `1234`, Database: `obsolyx`)

---

## ✅ **LATEST UPDATE: February 9, 2026 - Advanced SQL & PL/SQL Implementation**

### 🎓 **DBMS Class Requirements - All Topics Covered**

#### **1. PL/SQL Functions Created (4)**
- ✅ `calculate_discounted_price()` - Calculate product final price with exception handling
- ✅ `get_stock_status()` - Get human-readable stock status with CASE statement
- ✅ `calculate_order_totals()` - Calculate shipping, tax, and total with conditional logic
- ✅ `validate_coupon()` - Validate coupon with multiple IF/ELSIF conditions

#### **2. Stored Procedures Created (3)**
- ✅ `process_order()` - Complete order processing with transaction, loops, and exception handling
- ✅ `update_order_status()` - Update order status with validation using CASE statement
- ✅ `generate_sales_report()` - Generate analytics with FOR loops and aggregations

#### **3. Triggers Created (5)**
- ✅ `trg_log_product_update` - Log price changes on product updates
- ✅ `trg_check_stock_quantity` - Prevent negative stock, warn on low stock
- ✅ `trg_handle_order_update` - Log order status changes, auto-update payments
- ✅ `trg_restore_stock_on_cancel` - Restore stock when order is cancelled (with FOR loop)
- ✅ `trg_validate_cart_item` - Validate cart quantities against available stock

#### **4. Views Created (4)**
- ✅ `v_product_catalog` - Product listing with CASE statements and LEFT JOINs
- ✅ `v_order_summary` - Order details with multiple JOINs and aggregates
- ✅ `v_top_selling_products` - Sales analytics with GROUP BY and HAVING
- ✅ `v_customer_statistics` - Customer segmentation with CASE statement

#### **5. Advanced SQL Features Implemented**
- ✅ **JOINs:** INNER JOIN, LEFT JOIN, multiple-table joins (50+ instances)
- ✅ **Subqueries:** SELECT subqueries, WHERE subqueries, FROM subqueries, correlated subqueries (30+ instances)
- ✅ **SET Operations:** UNION ALL for category performance comparison
- ✅ **CASE Statements:** 25+ instances for data classification and conditional logic
- ✅ **Aggregates:** COUNT(), SUM(), AVG(), MAX(), MIN() with GROUP BY
- ✅ **Window Functions Concept:** DISTINCT ON for primary image selection

#### **6. Controllers Enhanced**
- ✅ **orderController.js** - Now uses stored procedure for order creation, advanced SQL with CASE and subqueries
- ✅ **productController.js** - Uses PL/SQL functions, multiple CASE statements, complex subqueries

#### **7. Files Created/Modified**
**Created:**
- `backend/database/plsql_enhancements.sql` - All PL/SQL code (700+ lines)
- `backend/scripts/installPlsqlEnhancements.js` - Installation script
- `backend/scripts/testEnhancements.js` - Comprehensive test suite
- `backend/scripts/fixDuplicateCategories.js` - Removed duplicate categories
- `docs/SQL_FEATURES_DOCUMENTATION.md` - Complete feature documentation

**Enhanced:**
- `backend/controllers/orderController.js` - Advanced SQL implementation
- `backend/controllers/productController.js` - PL/SQL functions integration
- `frontend/src/pages/Home.jsx` - Fixed fluctuating progress bars

#### **8. All Tests Passing ✅**
- ✅ PL/SQL Functions: calculate_discounted_price, get_stock_status, calculate_order_totals, validate_coupon
- ✅ CASE Statements: Properly classifying orders, products, and stock status
- ✅ Subqueries: Aggregating sales, reviews, images correctly
- ✅ JOINs: Fetching related data from multiple tables
- ✅ Views: All 4 views accessible and functioning
- ✅ Triggers: All 5 triggers installed and active
- ✅ Loops: FOR loops working in procedures and triggers
- ✅ Conditionals: IF/ELSIF/ELSE logic functioning correctly
- ✅ Exception Handling: Proper error handling throughout PL/SQL code

### 📊 **Implementation Statistics**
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

### 🔧 **Bug Fixes Today**
- ✅ Fixed duplicate categories in database (8 duplicates removed)
- ✅ Fixed fluctuating progress bars in Flash Deals section (now stable)
- ✅ Updated all SQL queries to use correct column names (created_at instead of order_date)

---

## ✅ Completed Work

### 1. Database Setup
- [x] PostgreSQL 18 installed
- [x] Database `obsolyx` created
- [x] Schema executed with 17 tables:
  - users, categories, brands, products, product_images
  - product_specifications, inventory, shopping_cart, cart_items
  - orders, order_items, payments, shipments, returns
  - reviews, addresses, wishlists
- [x] OAuth columns added (google_id, facebook_id, auth_provider)

### 2. Backend Development
- [x] Express server with all routes configured
- [x] Controllers created:
  - userController.js (register, login, profile, password change)
  - productController.js
  - orderController.js
  - categoryController.js
  - cartController.js
  - reviewController.js
  - addressController.js
  - inventoryController.js
  - paymentController.js
  - shipmentController.js
  - returnController.js
  - specificationController.js
  - **oauthController.js** (Google & Facebook OAuth)
- [x] OAuth routes (`/api/auth/google`, `/api/auth/facebook`)
- [x] Auth middleware with JWT authentication
- [x] Error handling middleware
- [x] Database connection config (password as string fix)
- [x] Root route added (`/` endpoint)

### 3. Frontend Development
- [x] React + Vite setup
- [x] React Router configured
- [x] Context providers:
  - AuthContext (login/register API integration + OAuth methods)
  - CartContext (with parseFloat fixes for prices)
  - ThemeContext (dark mode toggle)
- [x] Components:
  - Navbar, Footer, Layout, ProductCard
- [x] Pages:
  - Home (with Flash Deals, Best Sellers, Categories, Discount Banner)
  - Products, ProductDetail
  - Cart, Checkout
  - Login, Register (with Google Sign-In button)
  - Dashboard (user stats, orders, deals)
  - About, Contact

### 4. Styling & UI
- [x] Alibaba-style dark theme implemented
- [x] Dark mode colors lightened (was too dark):
  - Background: `#1e2128` (lighter)
  - Card bg: `#262a33`
  - Orange accent: `#ffaa80` (softer, less bright)
- [x] Product placeholder images from Unsplash (category-specific)
- [x] Flash deals with countdown timer
- [x] Responsive design

### 5. Authentication Flow
- [x] Register page with first_name, last_name, email, password, phone
- [x] Login page redirects to /dashboard after success
- [x] JWT token stored in localStorage
- [x] Protected routes with authMiddleware
- [x] User/Admin account type selection on Register and Login pages
- [x] **Google OAuth fully integrated** (official Google Sign-In button)
- [x] Facebook OAuth UI ready (removed from UI - too complex to configure)
- [x] Admin login validation - checks is_admin flag
- [x] Auto-redirect to Admin Dashboard for admin users
- [x] Google user data saved to database (name, email, profile picture)

### 6. Admin Panel
- [x] Admin Dashboard page created (/admin)
- [x] Admin sidebar with navigation
- [x] Dashboard overview with stats (products, orders, categories, revenue)
- [x] Products management (add, view, delete products)
- [x] Categories management (add, view, delete categories)
- [x] Orders management view
- [x] Admin-only access control
- [x] Admin link in Navbar for admin users

### 7. UI Improvements
- [x] Best Sellers section now uses horizontal scrollable product cards
- [x] Smaller, compact product cards with horizontal layout
- [x] Add to Cart button on horizontal cards

### 8. Bug Fixes (January 29, 2026)
- [x] Fixed database password conversion (wrapped in String())
- [x] Fixed API path for Vite proxy (changed to relative `/api`)
- [x] Fixed blank page issue (base_price.toFixed error - PostgreSQL returns strings)
- [x] Added parseFloat() wrapper to all price calculations across:
  - Home.jsx (6 occurrences)
  - Cart.jsx (2 occurrences)
  - Checkout.jsx (2 occurrences)
  - Dashboard.jsx (3 occurrences)
  - CartContext.jsx (3 occurrences)
  - Profile.jsx, Orders.jsx, OrderDetail.jsx (price displays)
- [x] Fixed user.user_id → user.id in CartContext
- [x] Added try-catch for localStorage JSON parsing (prevents crashes)
- [x] Google Sign-In button now renders using official Google SDK

---

## ⚠️ Problems Encountered & Solutions

### Problem 1: Export Errors
**Issue:** `export 'AuthContext' (imported as 'AuthContext') was not found`
**Solution:** Fixed context exports - both named and default exports added

### Problem 2: Database Schema Mismatch
**Issue:** userController used wrong column names (`name` instead of `first_name`, `last_name`)
**Solution:** Updated userController.js to use correct schema fields (`first_name`, `last_name`, `password_hash`)

### Problem 3: userController.js Deleted
**Issue:** File was deleted during edit attempt but not recreated
**Solution:** Recreated the file with proper schema fields

### Problem 4: Backend Port Already in Use
**Issue:** `EADDRINUSE: address already in use :::5000`
**Solution:** Server was already running - this is not an error, just confirmation

### Problem 5: "Cannot GET /" on Backend
**Issue:** No root route defined
**Solution:** Added root route in server.js returning API info

### Problem 6: Empty Product Images
**Issue:** Best Sellers section showing empty gaps instead of images
**Solution:** Added `getPlaceholderImage()` function in ProductCard.jsx that returns Unsplash images based on product category

### Problem 7: Server Crashes After Start
**Issue:** Server starts then immediately stops
**Solution:** Use `Set-Location` instead of `cd` in PowerShell, run from correct directory

### Problem 8: Database Connection Failed (January 29)
**Issue:** PostgreSQL password not being recognized
**Solution:** Wrapped password in `String()` in `database.js`: `password: String(process.env.DB_PASSWORD || '1234')`

### Problem 9: Blank Page on Frontend (January 29)
**Issue:** App showed blank dark page, error: `product.base_price.toFixed is not a function`
**Cause:** PostgreSQL returns DECIMAL/NUMERIC as strings, not numbers
**Solution:** Added `parseFloat()` wrapper to all price calculations across 6+ files

### Problem 10: Google OAuth Not Working (January 29)
**Issue:** Google Sign-In button not appearing or not responding
**Solution:** 
- Used `google.accounts.id.renderButton()` to render official Google button
- Added proper useCallback for handleGoogleCallback
- Added delayed initialization in case SDK loads late

---

## 🔧 How to Start the Project

### Backend (Terminal 1):
```powershell
Set-Location "c:\Users\HP\Desktop\Obsolyx\backend"
node server.js
```
Server runs on: http://localhost:5000

### Frontend (Terminal 2):
```powershell
Set-Location "c:\Users\HP\Desktop\Obsolyx\frontend"
npm run dev
```
App runs on: http://localhost:3000

---

## 📁 Key File Locations

### Backend
- `backend/server.js` - Main server file
- `backend/controllers/userController.js` - Auth & user management
- `backend/routes/userRoutes.js` - User API routes
- `backend/middleware/authMiddleware.js` - JWT protection
- `backend/config/database.js` - PostgreSQL connection
- `backend/.env` - Environment variables

### Frontend
- `frontend/src/App.jsx` - Main app with routes
- `frontend/src/context/AuthContext.jsx` - Auth state & API calls
- `frontend/src/pages/Home.jsx` - Homepage with deals
- `frontend/src/pages/Dashboard.jsx` - User dashboard
- `frontend/src/components/ProductCard.jsx` - Product display with images
- `frontend/src/index.css` - Global styles & dark mode colors

---

## 🚧 Pending/TODO

1. [x] ~~Add Dashboard route to App.jsx~~ (Done)
2. [x] ~~Test full signup → login → dashboard flow~~ (Done - Backend API tested successfully)
3. [ ] Seed database with sample products and categories
4. [ ] Add product images to database
5. [ ] Implement order placement flow
6. [ ] Add user profile edit functionality
7. [ ] Implement wishlist feature
8. [ ] Add search functionality
9. [ ] Payment integration
10. [x] ~~Implement OAuth for Google/Facebook login~~ (Done - Full implementation added)

---

## 🔐 OAuth Setup (Google & Facebook)

### What's been implemented:
- Backend OAuth controller (`backend/controllers/oauthController.js`)
- OAuth routes (`backend/routes/oauthRoutes.js`)
- Frontend integration in Login.jsx and Register.jsx
- AuthContext updated with `loginWithGoogle` and `loginWithFacebook` methods
- Database schema updated with `auth_provider`, `google_id`, `facebook_id` columns
- Google Sign-In SDK loaded in index.html

### To enable OAuth:
1. **Google OAuth:**
   - Go to https://console.cloud.google.com/
   - Create OAuth 2.0 credentials
   - Add `http://localhost:3000` to Authorized JavaScript origins
   - Copy Client ID to `frontend/.env` as `VITE_GOOGLE_CLIENT_ID`

2. **Facebook OAuth:**
   - Go to https://developers.facebook.com/
   - Create an app
   - Add `http://localhost:3000` to Valid OAuth Redirect URIs
   - Copy App ID to `frontend/.env` as `VITE_FACEBOOK_APP_ID`

---

## 🔑 Environment Variables (.env)
```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=obsolyx
DB_USER=postgres
DB_PASSWORD=1234
JWT_SECRET=obsolyx_secret_key_2024
```

---

## 📝 Notes for Next Session
- Both servers need to be started in separate terminals
- PostgreSQL must be running before starting backend
- If port 5000 is in use, stop all node processes: `Stop-Process -Name "node" -Force`
- Frontend auto-reloads on file changes (Vite HMR)
- Backend needs manual restart after changes (or use nodemon)

---

## ✅ Completed on January 30, 2026

### DBMS Project Evaluation Preparation (40% Milestone)
- [x] Created comprehensive ERD documentation (`docs/ERD_DOCUMENTATION.md`)
  - 17 entities with all attributes
  - 20+ relationships with cardinalities
  - Visual ASCII diagram
- [x] Created Schema documentation (`docs/SCHEMA_DOCUMENTATION.md`)
  - All 17 tables documented with CREATE statements
  - Primary keys, foreign keys, constraints listed
- [x] Created Database Connection Demo script (`backend/scripts/dbConnectionDemo.js`)
  - Successfully tested all CRUD operations
  - SELECT, INSERT, UPDATE, DELETE all working
  - JOIN operations verified
  - Transaction handling demonstrated
- [x] Created Evaluation Summary (`docs/DBMS_EVALUATION_SUMMARY.md`)
- [x] Verified database has sample data (10 categories, 12 products)

---

## 📅 Plan for Next Session (January 31, 2026)

### Priority 1: Test & Fix Google OAuth
- [ ] Test Google Sign-In button on login page
- [ ] Verify user data is saved to database after Google login
- [ ] Test redirect to dashboard after Google login
- [ ] Debug any remaining OAuth issues

### Priority 2: Complete Core Features
- [ ] Implement product search functionality
- [ ] Add product filtering (by category, price, brand)
- [ ] Test Add to Cart flow (guest and logged-in)
- [ ] Test Checkout flow
- [ ] Implement order placement

### Priority 3: User Profile Features
- [ ] User profile edit (name, phone, profile picture)
- [ ] Address management (add/edit/delete)
- [ ] Order history display
- [ ] Password change functionality

### Priority 4: Admin Panel Enhancements
- [ ] Add product images upload
- [ ] Edit existing products
- [ ] View order details
- [ ] Update order status
- [ ] User management (view all users)

### Nice to Have (If Time Permits)
- [ ] Wishlist functionality
- [ ] Product reviews & ratings
- [ ] Email notifications (order confirmation)
- [ ] Payment integration (Stripe/PayPal mock)

---

## 🎯 Session Goals Summary
1. **Must Do:** Test Google OAuth end-to-end
2. **Should Do:** Complete search & filter functionality
3. **Could Do:** User profile features
4. **Won't Do (This Session):** Payment integration, email notifications
---

## ✅ Completed on February 2, 2026

### Database Refactoring - Roles Table Implementation
- [x] Created `roles` table with `role_id` (PK) and `role_name` attributes
- [x] Established many-to-one relationship between `users` and `roles` (total participation)
- [x] Replaced `is_admin` BOOLEAN field with `role_id` foreign key in users table
- [x] Created migration script (`backend/database/roles_migration.sql`) to:
  - Create roles table with default roles ('user', 'admin')
  - Migrate existing data from is_admin to role_id
  - Add foreign key constraint with RESTRICT on delete
- [x] Updated all backend controllers:
  - `userController.js`: Register, login, and profile now use role_id
  - `oauthController.js`: Google/Facebook auth now use role_id
- [x] Added `adminOnly` middleware in `authMiddleware.js` for role-based access control
- [x] Updated frontend Register.jsx to send role_id (1 for user, 2 for admin)
- [x] Updated demo script `dbConnectionDemo.js` to use role_id
- [x] Backend now returns computed `is_admin` field (role_id === 2) for backward compatibility
- [x] Frontend pages (Login, Admin, Navbar) continue to work with computed is_admin

### Benefits of This Refactoring:
- **Eliminates redundancy**: Single source of truth for user roles
- **Better scalability**: Easy to add new roles in future (e.g., moderator, vendor)
- **Database normalization**: Proper relational design with FK constraints
- **Referential integrity**: RESTRICT on delete prevents orphaned users
- **Total participation**: Every user must have a role (NOT NULL constraint)
---

##  Completed on February 2, 2026 (Afternoon Session)

### Full Product Purchase Process Implementation
- [x] **Product Management:**
  - Enhanced product controller to handle image URLs on creation
  - Admin can add products with image URLs via existing form
  - Images stored in product_images table with transaction support
  
- [x] **Cart Functionality:** (Already implemented, verified working)
  - Add products to cart (authenticated & guest users)
  - Update quantities with stock validation
  - Remove items from cart
  - Clear entire cart
  - Cart persists in localStorage for guests, database for logged-in users
  
- [x] **Checkout Process:**
  - Login required before checkout (redirect to /login?redirect=checkout)
  - Address selection or creation during checkout
  - Payment method selection
  - Order creation from cart with full transaction support
  - Automatic stock deduction
  - Cart cleared after successful order
  
- [x] **Order Management:**
  - `createOrderFromCart` endpoint: Converts cart to order with full transaction
  - Order includes: subtotal, shipping (dollars10 or free over dollars100), tax (10%), total
  - Payment record created (pending status)
  - Stock quantities updated atomically
  - Full order details with items and addresses
  
- [x] **Invoice System:**
  - Created Invoice.jsx page with professional invoice layout
  - Displays order details, items with images, totals, addresses
  - Print functionality for invoices
  - Redirects to invoice after order placement
  - Responsive design with print-optimized styles
  
- [x] **User Orders Display:**
  - Orders page fetches user orders from `/orders/my-orders`
  - Shows order history with status, dates, totals
  - Filter by status (all, pending, processing, shipped, delivered, cancelled)
  - Links to order details and invoices
  - Dashboard shows recent 5 orders with stats
  
- [x] **Admin Sales Management:**
  - Admin can view all orders from all users
  - Order list includes customer name, email, status, total
  - Full order details with customer information
  - Order status can be updated (ready for implementation)
  - Sales revenue tracking in dashboard stats
  
- [x] **Route Updates:**
  - Added `/orders/create` (POST) - Create order from cart
  - Added `/orders/my-orders` (GET) - Get user orders
  - Added `/orders` (GET, admin only) - Get all orders
  - Added `/orders/:id/status` (PUT, admin only) - Update order status
  - Added `/invoice/:id` route in frontend
  - Protected routes with authMiddleware and adminOnly
  
- [x] **Authentication Guards:**
  - Checkout requires login
  - Orders page requires login
  - Invoice page requires login
  - Cart works for both guest and authenticated users
  - Admin orders endpoint protected with adminOnly middleware

### Purchase Flow Summary:
1. User browses products and adds to cart
2. User must login before checkout
3. User selects/creates shipping address
4. User chooses payment method
5. Order is created, cart is converted to order
6. Stock is automatically deducted
7. User is redirected to invoice page
8. Order appears in user's Orders page
9. Admin can view order in Admin panel

### Files Modified/Created:
**Backend:**
- `controllers/productController.js` - Image URL support
- `controllers/orderController.js` - Complete rewrite with createOrderFromCart
- `routes/orderRoutes.js` - Updated routes with auth protection

**Frontend:**
- `pages/Checkout.jsx` - Updated to use new order creation API
- `pages/Invoice.jsx` - NEW - Professional invoice display
- `pages/Invoice.css` - NEW - Invoice styling with print support
- `pages/Orders.jsx` - Updated to fetch from /orders/my-orders
- `pages/Dashboard.jsx` - Updated to show recent orders
- `pages/Admin.jsx` - Enhanced orders display with customer info
- `App.jsx` - Added /invoice/:id route

---

## 🔧 February 2, 2026 Session - Database & Schema Fixes

### Issues Fixed:
1. **Roles Table Implementation:**
   - Created `roles` table with role_id (1=user, 2=admin)
   - Updated `users` table: removed `is_admin`, added `role_id` FK
   - Created migration scripts for safe role transition
   - Updated all controllers to use role_id instead of is_admin

2. **Cart Controller Table Name Fix:**
   - Fixed references from `carts` to `shopping_cart` (schema name)
   - Updated getCart(), addToCart(), clearCart() functions
   - Added product validation before adding to cart

3. **Database Schema Corrections:**
   - Product images stored in `product_images` table (not in products)
   - Updated productController to fetch images via subquery
   - Fixed cartController to get image_url from product_images
   - Fixed reviewController to use `created_at` instead of `review_date`
   - Fixed specificationController to read from products.specifications JSONB

4. **Database Seeding:**
   - Created `scripts/seedProducts.js` - Added 15 products & 8 categories
   - Created `scripts/createRoles.js` - Set up roles table
   - Created `scripts/updateUsersTable.js` - Migrated users to role_id

5. **Address Schema Fix:**
   - Updated addressController to match actual schema fields:
     - street_address (not street)
     - postal_code (not zip_code)
     - full_name, phone, state fields added
   - Updated Checkout.jsx to send correct field names

### Files Modified:
**Backend Controllers:**
- `controllers/userController.js` - Role-based authentication
- `controllers/oauthController.js` - Updated for role_id
- `controllers/cartController.js` - Fixed table names, added image fetching
- `controllers/productController.js` - Added image_url subquery
- `controllers/reviewController.js` - Fixed date column reference
- `controllers/specificationController.js` - JSONB-based specs
- `controllers/addressController.js` - Schema field alignment
- `controllers/orderController.js` - Fixed createOrderFromCart typo

**Frontend:**
- `pages/Register.jsx` - Sends role_id (1 or 2)
- `pages/Checkout.jsx` - Added state field, fixed address fields

**Scripts:**
- `scripts/seedProducts.js` - NEW
- `scripts/createRoles.js` - NEW
- `scripts/updateUsersTable.js` - NEW

---

## ⚠️ KNOWN ISSUES TO FIX NEXT SESSION

### 1. Add to Cart Not Working (PRIORITY)
**Problem:** Products display correctly but can't be added to cart
**Symptoms:**
- API call to `/api/cart/:userId/items` returns 500 error
- Cart page shows errors fetching cart
- Product detail page has 500 errors

**Investigation Needed:**
- Check if cart controller is receiving correct product_id
- Verify user_id is being passed correctly
- Check backend logs for actual error message
- Verify cart_items table structure matches queries

**Debugging Steps:**
1. Open browser console (F12) → Network tab
2. Try adding product to cart
3. Click failed request to see response body
4. Check backend terminal for error logs
5. Verify product_id and user_id values

### 2. Frontend Issues
- Google OAuth button width warning (cosmetic)
- React Router v7 deprecation warnings (non-critical)

### 3. Backend Server Management
- Server needs manual restart after controller changes
- Consider adding nodemon or similar auto-restart tool
- Add npm script: `"dev": "nodemon server.js"`

---

## 📝 Development Notes

### Current Database State:
- **Roles:** 2 roles (1=user, 2=admin) ✅
- **Products:** 15 products across 8 categories ✅
- **Users:** Schema updated with role_id FK ✅
- **Tables:** All 17 tables exist ✅

### Key Schema Relationships:
- users.role_id → roles.role_id
- products → product_images (one-to-many)
- products.specifications (JSONB column)
- shopping_cart → cart_items
- orders → order_items

### Important Patterns:
- Images: Fetched via subquery from product_images
- Specs: Stored as JSONB in products table
- Auth: JWT with role_id for permissions
- Orders: Transaction-based creation from cart

---

## � February 7, 2026 Session - Product Detail Page Improvements

### Changes Implemented:

1. **Admin Access Verification:**
   - Confirmed all admins have equal power and access (role_id = 2)
   - Single admin role - no hierarchy or permission levels
   - All admins see identical dashboard and features:
     - Products, Categories, Orders, Coupons, Users management
     - Full CRUD capabilities across all admin features
   - Implementation: `adminOnly` middleware checks `role_id === 2`
   - Frontend: `user.is_admin` computed from `role_id === 2`

2. **Product Detail Page Cleanup:**
   - ✅ Removed "Related Products" section completely
   - ✅ Removed thumbnail gallery below main image
   - ✅ Single main product image display only
   - ✅ Cleaned up unused state variables (selectedImage, relatedProducts)

3. **Product Image Improvements:**
   - ✅ Reduced main image size (max-width: 450px, centered)
   - ✅ Changed from `object-fit: cover` to `contain` for better display
   - ✅ Added 20px padding around image
   - ✅ Fixed broken images with smart placeholder system:
     - Added `getPlaceholderImage()` function (same logic as ProductCard)
     - Category-specific fallback images from Unsplash:
       - CPUs (Ryzen/Intel) → processor images
       - GPUs (RTX/GeForce) → graphics card images
       - RAM/Memory → memory module images
       - Storage/SSD → drive images
       - Motherboards, PSU, Cases, Cooling → appropriate images
     - Added `onError` handler to catch failed image loads
     - Images now always display even if URLs are broken

4. **Files Modified:**
   - `frontend/src/pages/ProductDetail.jsx`:
     - Removed relatedProducts state and API call
     - Removed selectedImage state
     - Removed productImages array (using single image)
     - Added getPlaceholderImage() function
     - Removed Related Products component section
     - Removed thumbnail gallery component
     - Added image error handling
   - `frontend/src/pages/ProductDetail.css`:
     - Updated .main-image with max-width and centering
     - Changed object-fit to contain
     - Removed all thumbnail-related styles
     - Removed related-products styles
     - Removed margin-bottom from main-image

### Current Product Detail Page State:
- Clean, focused single-image display
- Professional product information layout
- Working image fallbacks for all product types
- No distracting thumbnails or related products
- Responsive and well-sized images

---

## �🎯 Next Actions (When Resuming)

1. **Debug Add to Cart:**
   - Start backend: `cd backend; node server.js`
   - Check terminal for errors when adding to cart
   - Verify cart_items INSERT query syntax
   - Test with authenticated user

2. **Test Full Purchase Flow:**
   - Register new user → Login
   - Browse products → Add to cart
   - Checkout → Create order
   - View invoice → Track order

3. **Admin Testing:**
   - Register admin user (role_id=2)
   - Access admin panel
   - View all orders
   - Manage products

---

## 💡 Helpful Commands

### Database:
```sql
-- Check roles
SELECT * FROM roles;

-- Check if user has role_id
SELECT user_id, email, role_id FROM users;

-- Check products
SELECT product_id, name FROM products LIMIT 5;

-- Check cart structure
\d cart_items
\d shopping_cart
```

### Backend:
```bash
cd backend
node server.js                    # Start server
node scripts/seedProducts.js      # Re-seed if needed
node scripts/createRoles.js       # Recreate roles
```

### Frontend:
```bash
cd frontend
npm run dev                       # Start on port 3000
```

---

## ✅ Completed on February 4, 2026

### Complete Coupon Management System
- [x] **Backend Implementation:**
  - Created `controllers/couponController.js` with full CRUD operations
  - Implemented `validateCoupon()` - Validates expiry, min amount, usage limits
  - Implemented `createCoupon()`, `updateCoupon()`, `deleteCoupon()`, `getAllCoupons()`
  - Implemented `incrementCouponUsage()` - Tracks coupon usage count
  - Created `routes/couponRoutes.js` with authentication-protected endpoints
  - Integrated coupon validation into `orderController.js` (createOrderFromCart)
  - Order creation now accepts `coupon_code` parameter and applies discount

- [x] **Frontend Coupon System:**
  - Updated `pages/Checkout.jsx` with coupon UI and validation
  - Added coupon state management (code, applied, discount, error)
  - Implemented `handleApplyCoupon()` - Calls /api/coupons/validate
  - Implemented `handleRemoveCoupon()` - Clears applied coupon
  - Added success/error messaging for coupon application
  - Order submission includes coupon_code for backend validation
  - Created coupon CSS styling in Checkout.css

- [x] **Admin Coupon Management UI:**
  - Added "Coupons" tab in Admin panel navigation
  - Created coupon creation modal with all fields:
    - Code (text, uppercase)
    - Discount type (percentage/fixed)
    - Discount value
    - Minimum order amount
    - Description
    - Start/end dates (datetime-local)
    - Max uses (optional, unlimited if empty)
    - Active status toggle
  - Created coupons table displaying all coupons
  - Added activate/deactivate toggle button
  - Added delete coupon functionality
  - Added coupon usage tracking display (used/max)
  - Modal title changes based on add/edit mode

- [x] **Coupon Validation Rules:**
  - Code must exist and be active
  - Current date must be between start_date and end_date
  - Order total must meet minimum_order_amount
  - Coupon must not exceed max_uses (if set)
  - Supports percentage (%) and fixed amount ($) discounts
  - Usage count incremented after successful order

### Admin Interface Modifications
- [x] **Dashboard Statistics:**
  - Total Products now shows sum of stock_quantity (products in inventory)
  - Changed from counting product types to counting actual stock units
  - Updated `fetchAdminData()` to calculate totalProductsInStock

- [x] **Admin Shopping Restrictions:**
  - Cart icon hidden for admin users in Navbar
  - Cart page blocks admin access with redirect to /products
  - Product cards don't show "Add to Cart" button for admins
  - ProductDetail page shows "Edit Product Details" button for admins
  - Admins cannot buy products (business logic enforced)

- [x] **Product Editing System:**
  - Added `loadProductForEdit()` function to load product data
  - Modal title changes to "Edit Product" when editing
  - Submit button text changes to "Update Product" when editing
  - Product editing uses PUT `/products/:id` instead of POST
  - Fixed to update existing product instead of creating duplicate
  - Edit button added to products table in admin panel
  - URL parameter support: `/admin?edit=123` loads product for editing
  - Clicking product as admin redirects to admin panel with edit mode

### Cart Fixes & Improvements
- [x] **Cart Functionality Restored:**
  - Fixed Navbar cart conditional rendering
  - Fixed `useEffect` import in Cart.jsx
  - Cart now works for all non-admin users (logged in and guests)
  - Conditional logic: `(!user || !user.is_admin)` ensures guests can shop

- [x] **Cart Editing Features Fixed:**
  - Fixed `updateQuantity()` to use `cart_item_id` instead of `product_id`
  - Fixed `removeFromCart()` to use `cart_item_id` instead of `product_id`
  - Cart items now properly update quantities (+/- buttons work)
  - Remove item button now works correctly
  - Backend expects `cart_item_id` from `cart_items` table
  - Falls back to `product_id` for guest users (localStorage)

### Files Created:
- `backend/controllers/couponController.js` - Full coupon management
- `backend/routes/couponRoutes.js` - Coupon API routes
- Coupon CSS in `frontend/src/pages/Checkout.css`
- Coupon CSS in `frontend/src/pages/Admin.css`

### Files Modified:
- `backend/controllers/orderController.js` - Coupon validation in orders
- `backend/routes/couponRoutes.js` - Fixed auth middleware import
- `backend/server.js` - Added couponRoutes
- `frontend/src/pages/Admin.jsx` - Added coupon management tab & UI
- `frontend/src/pages/Checkout.jsx` - Coupon UI and validation
- `frontend/src/pages/Cart.jsx` - Fixed useEffect import, cart_item_id usage
- `frontend/src/pages/ProductDetail.jsx` - Admin edit button & quantity hide
- `frontend/src/components/Navbar.jsx` - Hide cart for admin
- `frontend/src/components/ProductCard.jsx` - Hide "Add to Cart" for admin
- `frontend/src/context/CartContext.jsx` - Fixed cart_item_id usage

### Key Features Summary:
1. **Coupon System:**
   - Admins create coupons with flexible rules
   - Users apply coupons at checkout
   - Backend validates all conditions before applying discount
   - Usage tracking prevents over-usage
   - Supports both percentage and fixed discounts

2. **Admin Experience:**
   - Cannot access cart or purchase products
   - Can edit products by clicking on them
   - Dashboard shows inventory count (stock quantity sum)
   - Full coupon management interface

3. **User Experience:**
   - Cart works seamlessly for guests and logged-in users
   - Can edit cart quantities easily
   - Can apply discount coupons at checkout
   - Product cards show "Add to Cart" buttons

### Bug Fixes:
- Fixed port 5000 EADDRINUSE errors (kill node processes)
- Fixed authenticateToken import error (changed to authMiddleware)
- Fixed product editing creating duplicates (now uses PUT)
- Fixed cart blank page (missing useEffect import)
- Fixed cart editing not working (cart_item_id vs product_id)
- Fixed navbar cart button not showing for users

---

## 🎯 Next Session Priorities

### High Priority:
1. **Test Complete Purchase Flow:**
   - User adds product to cart → checkout → apply coupon → place order
   - Verify coupon discount is correctly applied to order total
   - Verify coupon usage count increments
   - Test coupon expiry and validation rules

2. **Admin Coupon Management Testing:**
   - Create coupons with different types (percentage/fixed)
   - Test date range validation
   - Test minimum order amount enforcement
   - Test max uses limit
   - Test activate/deactivate functionality

3. **Product Image Upload System:**
   - Already implemented with multer
   - Need to test image upload and display
   - Verify images persist and load correctly

### Medium Priority:
1. **Order Management:**
   - Admin order status updates
   - Order tracking for users
   - Order cancellation
   - Return/refund processing

2. **Product Management:**
   - Bulk product operations
   - Product categories management
   - Inventory tracking and alerts
   - Out of stock handling

3. **User Profile Features:**
   - Profile picture upload
   - Address management UI improvements
   - Order history filtering
   - Wishlist implementation

### Low Priority:
1. **Analytics & Reports:**
   - Sales reports by date range
   - Popular products tracking
   - Revenue charts
   - Customer insights

2. **Notifications:**
   - Order confirmation emails
   - Shipping updates
   - Coupon expiry reminders

3. **Advanced Features:**
   - Product recommendations
   - Recently viewed products
   - Compare products
   - Advanced search filters

---

## 💡 Technical Notes

### Coupon System Architecture:
- **Database:** Coupons table with discount rules and usage tracking
- **Backend:** Validation happens in orderController during order creation
- **Frontend:** User-friendly UI with real-time validation feedback
- **Security:** Admin-only coupon creation with authMiddleware protection

### Cart System Design:
- **Authenticated Users:** Cart stored in database with cart_item_id
- **Guest Users:** Cart stored in localStorage with product_id
- **Sync:** Guest cart can be merged with user cart on login (future enhancement)

### Admin vs User Logic:
- **Check:** `user.is_admin` (computed from role_id === 2)
- **Cart Access:** `(!user || !user.is_admin)` allows guests and users
- **Product Cards:** Conditional rendering based on admin status
- **Routes:** useEffect redirects in pages that admins shouldn't access

---

## 🔧 Current Application State

### Working Features:
✅ User registration and login
✅ Admin registration and login  
✅ Product browsing and search
✅ Add to cart (users and guests)
✅ Cart management (edit quantities, remove items)
✅ Checkout with address selection
✅ Coupon application at checkout
✅ Order creation with coupon discounts
✅ Invoice generation
✅ Order history viewing
✅ Admin product management (add, edit, delete)
✅ Admin coupon management (create, activate, delete)
✅ Image upload for products
✅ Stock tracking and updates
✅ Role-based access control (all admins have equal access)
✅ Product detail page with optimized image display
✅ Smart image fallbacks for broken/missing product images
✅ Clean product detail UI (no thumbnails or related products)

### Known Issues:
⚠️ None reported - all major features working

### Environment:
- Backend: http://localhost:5000 (Node.js + Express)
- Frontend: http://localhost:3001 (React + Vite)
- Database: PostgreSQL 18 on localhost:5432
- Authentication: JWT tokens
- File Storage: Local uploads directory

---
