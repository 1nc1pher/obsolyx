# Obsolyx – Prioritized Task List
**Generated:** February 28, 2026  
**Last updated:** March 21, 2026 (Session handoff: coupon work paused for tomorrow)  
**Basis:** Full codebase audit (backend controllers/routes, frontend pages/services/context, DB scripts)

---

## Legend
- `🔴 P1` – Critical blockers; break core user flows right now  
- `🟠 P2` – High; required for a shippable e-commerce site  
- `🟡 P3` – Medium; quality, reliability, and security hardening  
- `🟢 P4` – Nice-to-have; polish and extras  

Estimated effort is in developer-hours (solo).

---

## Session Handoff (March 21, 2026)

### ✅ Done today
- Admin coupon UI improved (custom modal-based editor).
- Coupon model shifted toward product-based discount usage (no manual buyer code input flow).
- Cart/Checkout coupon UX cleaned up to avoid old conflicting code-based path.
- Matching logic hardened to reduce product/coupon mismatch issues.
- Admin coupon table aligned closer to buyer-visible pricing display.

### 🟡 Deferred to tomorrow
- Final coupon edge-case QA and remaining alignment based on real-user verification.
- Confirm no lingering mismatch between admin coupon product rows and buyer-applicable coupon unlock/apply flow.
- Final acceptance pass for the complete coupon business scenario.

---

## 🔴 P1 — Critical Blockers   ✅ ALL COMPLETE

### 1. ✅ Frontend: Add Protected Route wrapper  
**Files:** `frontend/src/components/ProtectedRoute.jsx` (new), `frontend/src/App.jsx`  
Created `<ProtectedRoute>` and `<AdminRoute>` HOC. Wrapped sensitive routes.

---

### 2. ✅ Frontend: Complete `api.js` service layer  
**File:** `frontend/src/services/api.js`, `frontend/src/context/AuthContext.jsx`  
Added request interceptor (auto Bearer token), response interceptor (auto-logout on 401), all service helpers.

---

### 3. ✅ Backend: Harden JWT secret  
**Files:** `backend/middleware/authMiddleware.js`, `backend/controllers/userController.js`, `backend/controllers/oauthController.js`  
Removed hardcoded fallback. Startup exit if `JWT_SECRET` missing (in `server.js` after `dotenv.config()`).

---

### 4. ✅ Backend: Input validation  
**Files:** `backend/middleware/validate.js` (new), `userRoutes.js`, `productRoutes.js`, `orderRoutes.js`, `couponRoutes.js`  
Installed `express-validator`. Added validation chains for register, login, password change, products, orders, coupons, payment intent.

---

### 5. ✅ Real Payment Gateway Integration (Stripe)  
**Files:** `backend/controllers/paymentController.js`, `backend/routes/paymentRoutes.js`, `frontend/src/pages/Checkout.jsx`, `server.js`  
Stripe integration with lazy init, PaymentIntent flow, webhook handler, raw body registration, CardElement on frontend. Graceful COD fallback when keys not configured.

---

### 6. ✅ Backend: Product Search & Filtering (basic)  
**File:** `backend/controllers/productController.js`  
Already implemented: `?category=`, `?brand=`, `?minPrice=`, `?maxPrice=`, `?search=`, `?sort=`, `?limit=`, `?offset=` — all using PL/SQL functions (`calculate_discounted_price`, `get_stock_status`), CASE statements, subqueries.

---

### ✅ Additional fixes applied during P1
- **Database schema reset**: Migrated from old `initDb.js` schema to `schema.sql` + PL/SQL enhancements
- **Rate limiting**: Added `express-rate-limit` on auth and general API routes
- **ESM/dotenv timing bugs**: Fixed JWT and Stripe initialization (lazy init pattern)
- **Checkout race condition**: Payment confirmed before order creation to prevent cart-clear-on-failure

---

## 🔴🟠 NEXT PRIORITY — Advanced Product Filtering & Specification System   ✅ ALL COMPLETE

> **This is a database systems showcase project. Advanced filtering with JSONB specs, 
> full-text search, dynamic facets, and pagination are the MOST IMPORTANT remaining tasks.**

### A. ✅ Backend: Advanced spec-based filtering + full-text search + pagination metadata
**File:** `backend/controllers/productController.js`  
Full rewrite of `getAllProducts` (~250 lines) + new `getProductFilters` endpoint:
- **JSONB spec filtering**: `?specs={"cores":16,"memory_type":"DDR5"}` → `specifications @> $N::jsonb` containment operator
- **Full-text search**: `to_tsvector('english', ...)` / `plainto_tsquery` with `ts_rank` relevance scoring, ILIKE fallback for partial matches
- **Stock/discount/rating filters**: `?in_stock=true`, `?on_sale=true`, `?rating_min=4` with subquery AVG
- **Multi-brand filter**: `?brand=AMD,Intel` comma-separated → `ANY($N::text[])`
- **Pagination metadata**: Window function `COUNT(*) OVER()` for total count, response `{ products, pagination: { page, limit, total, totalPages } }`
- **Sort options**: `price_asc`, `price_desc`, `rating`, `newest`, `name_asc`, `best_selling`, `most_reviewed`
- **Dynamic facets endpoint**: `GET /api/products/filters` → brands, priceRange, categories, specs (via `jsonb_each_text` + `ARRAY_AGG(DISTINCT)` per category)
- **SQL showcase**: JSONB `@>`, `to_tsvector`/`ts_rank`, window functions, CTEs, aggregate facets, parameterized queries
**Effort:** 5 h

---

### B. ✅ Frontend: Enhanced filter sidebar with dynamic facets + pagination  
**File:** `frontend/src/pages/Products.jsx`, `frontend/src/pages/Products.css`  
Complete rewrite of Products page with full filtering UI:
- **Dynamic facets**: Fetches from `/api/products/filters`, renders category-aware filter groups
- **Brand filter**: Checkbox groups populated from facets with search within brands
- **Price range**: Min/max inputs with range hint from facet data
- **Spec filters**: Dynamic per-category checkbox groups (Processors → cores/socket/tdp; GPUs → vram/memory_type; etc.)
- **Stock/Sale/Rating toggles**: "In Stock Only" switch, "On Sale" switch, star-rating minimum selector
- **Pagination controls**: Page numbers with ellipsis, prev/next, items-per-page selector (12/24/48)
- **Active filter chips**: Removable tags for each active filter with × button
- **URL sync**: All filters serialized to `URLSearchParams` for shareable URLs, parsed on mount
- **Collapsible filter groups**: Accordion sections for tidy sidebar
- **Result count + sort dropdown**: Shows total results, sort selector in header
**Effort:** 6 h

---

### C. ✅ Backend: Seed richer product data with detailed specifications  
**Files:** `backend/scripts/seedDetailedProducts.js` (new), `backend/database/seed_products.sql` (new, 713 lines)  
180 products across all 10 categories with rich JSONB specifications:
- **Processors** (20): cores, threads, base_clock, boost_clock, socket, tdp, cache, architecture, integrated_graphics
- **GPUs** (20): vram, memory_type, cuda_cores/stream_processors, boost_clock, tdp, ray_tracing, architecture
- **Motherboards** (18): socket, chipset, form_factor, memory_slots, max_memory, wifi, pcie_version
- **RAM** (18): capacity, speed, latency, voltage, modules, type
- **Storage** (18): capacity, read_speed, write_speed, interface, form_factor, type
- **Power Supplies** (18): wattage, efficiency_rating, modularity, fan_size
- **Cases** (18): form_factor, material, max_gpu_length, included_fans, tempered_glass
- **Cooling** (18): type, radiator_size, fan_count, noise_level, height, tdp_rating
- **Peripherals** (16): type, connectivity, switch_type, sensor, dpi, polling_rate
- **Networking** (16): wifi_standard, speed, ports, type, poe_support
- Includes varied stock levels (some out-of-stock), discounts (0–25%), inactive products, and seeded reviews for rating-filter testing
- Runner script with summary stats (total, per-category counts, OOS, discounted, spec keys)
**Effort:** 3 h

---

## 🟠 P2 — High Priority (Core Features)

### 7. ⬜ Frontend: Complete pagination UI  
**File:** `frontend/src/pages/Products.jsx`  
Connect to pagination metadata from task A. Add page controls, items-per-page selector.  
*Merged into task B above — verify after B is complete.*  
**Effort:** included in B

---

### 8. ✅ Transactional Email Notifications  
**Backend:** `services/emailService.js` (new), `controllers/orderController.js`, `controllers/userController.js`, `routes/userRoutes.js`, `middleware/validate.js`, `server.js`  
Full email notification system implemented:
- **Email service** (`services/emailService.js`): nodemailer with 3-tier transport (SMTP → SendGrid → Ethereal dev), reusable branded HTML email wrapper, 4 email templates
- **Order confirmation**: Sent after checkout with order summary table (items, subtotal, shipping, tax, total), shipping address
- **Shipping update**: Sent when order status → `shipped`, includes tracking number and carrier
- **Order status update**: Generic status email for processing/delivered/cancelled/returned with color-coded status badges
- **Password reset email**: CTA button linking to `/reset-password?token=`, 1-hour expiry notice
- **Password reset flow**: `POST /api/users/forgot-password` (crypto.randomBytes → SHA-256 stored), `POST /api/users/reset-password` (validate token + update password, atomic clear)
- **DB migration**: Added `reset_token`, `reset_token_expires` columns + partial index on `users`
- **Security**: Hashed token storage (SHA-256), generic response to prevent email enumeration, rate-limited forgot-password, express-validator on both endpoints
- **Non-blocking**: All emails fire-and-forget after HTTP response
**Effort:** 5 h

---

### 9. ✅ Frontend: Password Reset Flow  
**Pages:** `ForgotPassword.jsx` (new), `ResetPassword.jsx` (new)  
**Modified:** `App.jsx`, `Auth.css`  
Complete frontend password reset flow connecting to existing backend endpoints:

- **ForgotPassword page** (`/forgot-password`): Email input form, calls `POST /api/users/forgot-password`, success state with "Check Your Email" confirmation, rate-limit (429) error handling, tips for spam folder / 1-hour expiry, "Try Another Email" reset
- **ResetPassword page** (`/reset-password?token=`): Reads token from URL query param, new password + confirm password form, real-time password strength meter (Weak/Fair/Good/Strong with colored bars), live password-match indicator, client-side validation (8+ chars, letter + number, match check), password requirements checklist with green color when met, calls `POST /api/users/reset-password`, success state with "Go to Sign In" CTA, invalid/missing token error state with "Request New Link" CTA
- **Routes**: Both pages registered as public routes in `App.jsx`
- **Login link**: Already existed — `Forgot Password?` link on login page points to `/forgot-password`
- **CSS**: Added `.reset-success-icon`, `.reset-submitted-info`, `.reset-info-card` styles to shared `Auth.css`
**Effort:** 4 h

---

### 10. ✅ Frontend: Order Detail & Invoice pages – Auth token  
Resolved by task #2 (request interceptor in api.js injects token automatically). Verified working — COD orders create and display correctly.

---

### 11. ✅ Admin Panel: Order Management audit  
**File:** `frontend/src/pages/Admin.jsx`, `frontend/src/pages/Admin.css`  
Complete rewrite of Admin Orders tab:
- Status filter tabs (All/Pending/Processing/Shipped/Delivered/Cancelled) with live counts
- Order search by ID, customer name, or email
- Expandable table rows with chevron toggle for order detail
- Detail panel with 4 sections: Order Info (ID, date, priority, lifecycle), Shipping Details, Financial Summary (subtotal/shipping/tax/savings/total), Status Update controls
- Visual status timeline showing order progression
- Status dropdown with Update button (uses PL/SQL `update_order_status` procedure)
- Order items sub-table with product thumbnails, prices, quantities, stock status
- Revenue stats in header
- Responsive grid layout  
**Effort:** 3 h

---

### 11b. ✅ Admin Panel: Product CRUD with JSONB Specifications (CRITICAL)
**Files:** `frontend/src/pages/Admin.jsx`, `frontend/src/pages/Admin.css`, `backend/controllers/productController.js`, `backend/routes/productRoutes.js`  
Full product add/edit/delete with rich JSONB specification management — key database showcase feature:

**Backend (advanced SQL showcase):**
- `createProduct` rewritten: INSERT with JSONB `$N::jsonb`, transaction (BEGIN/COMMIT/ROLLBACK), CTE with RETURNING + JOINs + PL/SQL functions (calculate_discounted_price, get_stock_status)
- `updateProduct` rewritten: COALESCE pattern for optional partial updates, CASE expression for conditional JSONB replacement vs. preserve, image upsert logic, transaction-wrapped enriched response
- `deleteProduct` rewritten: Soft-delete (SET is_active=false) with hard-delete option (`?hard=true`), subquery ORDER reference check to prevent data loss, CASCADE cleanup across cart_items/wishlist_items/reviews/product_images
- New `getSpecTemplates` endpoint: Returns category-aware spec templates + queries DB with `jsonb_each_text` + `ARRAY_AGG(DISTINCT)` for existing values per category
- Product mutation routes now secured with `protect` + `adminOnly` middleware

**Frontend (comprehensive product management UI):**
- Product form completely rewritten with sectioned layout: Basic Info, Pricing & Inventory (live discount preview), Specifications (JSONB), Image
- Dynamic specification editor: category-aware templates (Processors → cores/threads/socket/etc., GPUs → vram/cuda_cores/etc., all 10 categories supported), select/number/boolean/text fields per spec type
- Custom spec key-value adder for non-standard specifications
- JSONB data preview (collapsible `<details>` showing raw JSON)
- Product table enhanced: thumbnail preview, search bar, category filter, sort (name/price/stock/date), discount tags, spec count badges, stock level indicators (in-stock/low-stock/out-of-stock)
- Delete modal with soft-delete vs. hard-delete options + safeguards
- Inactive product visual treatment (striped rows)
**Effort:** 6 h

---

### 12. ✅ Backend: Rate Limiting  
Added `express-rate-limit` in `server.js`. Auth limiter (20 req/15min), general limiter (100 req/15min).

---

### 13. ✅ Wishlist Feature  
**Backend:** `controllers/wishlistController.js` (new), `routes/wishlistRoutes.js` (new), `server.js`  
**Frontend:** `context/WishlistContext.jsx` (new), `pages/Wishlist.jsx` + `Wishlist.css` (new), `components/ProductCard.jsx`, `components/Navbar.jsx`, `App.jsx`, `services/api.js`  
Full wishlist system implemented:

**Backend (7 endpoints, all auth-protected):**
- `GET /api/wishlist` — Full wishlist with product details, PL/SQL functions (`calculate_discounted_price`, `get_stock_status`), JOINs, subqueries for images/ratings
- `GET /api/wishlist/ids` — Lightweight product ID set for heart-button state
- `POST /api/wishlist` — Add item with `ON CONFLICT DO NOTHING` (UNIQUE constraint), product validation
- `POST /api/wishlist/toggle` — Single endpoint to add/remove (optimized for heart button UX)
- `DELETE /api/wishlist/:productId` — Remove specific item with subquery ownership check
- `POST /api/wishlist/:productId/move-to-cart` — Transactional (BEGIN/COMMIT/ROLLBACK) move: validates stock, creates cart if needed, `ON CONFLICT` cart upsert, removes from wishlist
- `DELETE /api/wishlist/clear` — Bulk remove all items

**Frontend:**
- **WishlistContext**: Global state with `Set<productId>` for O(1) lookup, `isInWishlist()`, `toggleItem()`, `removeItem()`, `moveToCart()`, `clearAll()`, auto-fetches on auth change
- **Heart button on ProductCard**: Top-right `❤` overlay, filled/unfilled state, redirects to login if unauthenticated, hidden for admins
- **Wishlist page** (`/wishlist`): Grid layout with product cards (image, brand, name, category, rating, price, stock status, discount badges), "Move to Cart" and "Remove" actions per item, "Add All to Cart" and "Clear All" bulk actions, confirmation modal for clear, empty state with CTA, loading spinner
- **Navbar integration**: Heart icon with red badge count next to cart, "My Wishlist" in user dropdown menu with count badge
- **Protected route**: `/wishlist` requires authentication
- **DB**: Uses existing `wishlists` + `wishlist_items` tables with UNIQUE(wishlist_id, product_id) constraint
**Effort:** 4 h

---

### 14. ✅ Frontend: Cart Context – Persist to Backend  
`CartContext.jsx` already calls `/api/cart/${user.id}` when authenticated, falls back to localStorage for guests. Verified working.

---

### D. ✅ Review System Overhaul (Purchase-Verified Reviews + Image Uploads)
**Backend:** `controllers/reviewController.js` (full rewrite), `routes/reviewRoutes.js` (full rewrite), `database/review_system_migration.sql` (new)  
**Frontend:** `pages/ProductDetail.jsx` (review section rewrite), `pages/Dashboard.jsx` (new My Reviews tab), `pages/ProductDetail.css`, `pages/Dashboard.css`, `services/api.js`  
Complete review system with purchase verification, image uploads, and dual UI placement — key database showcase feature:

**Database migration:**
- `review_images` table (image_id SERIAL PK, review_id FK with CASCADE, image_url, sort_order, created_at)
- Added columns to `reviews`: title, is_verified_purchase, helpful_count, order_item_id FK, created_at, updated_at
- Indexes: `idx_reviews_verified`, `idx_reviews_user`, `idx_review_images_review`
- Unique constraint `uq_reviews_user_product` (one review per product per user)
- Verified-purchase backfill from order_items/orders

**Backend (7 endpoints, advanced SQL showcase):**
- `GET /api/reviews/product/:productId` — Public. Pagination + sort (newest/oldest/highest/lowest/helpful). Star distribution via `COUNT(*) FILTER(WHERE rating = N)` for 1–5. `json_agg(ORDER BY sort_order)` for images. Window function `COUNT(*) OVER()` for total count. Stats: avg_rating, total_reviews, verified_count, distribution object
- `GET /api/reviews/my-reviews` — Auth. User's reviews with product info + images via LEFT JOIN + json_agg
- `GET /api/reviews/eligible` — Auth. Products user purchased but hasn't reviewed: `DISTINCT ON(oi.product_id)` + `NOT EXISTS` subquery
- `POST /api/reviews` — Auth + multer (5 images max, 5MB each). Purchase verification via `EXISTS` on order_items/orders. Transaction: INSERT review → bulk INSERT review_images → COMMIT. Returns enriched review
- `PUT /api/reviews/:reviewId` — Auth (owner only). Transaction: UPDATE review → optionally DELETE specified images → INSERT new images
- `DELETE /api/reviews/:reviewId` — Auth (owner or admin). Cascade deletes images from DB + filesystem (`fs.unlink`)
- `POST /api/reviews/:reviewId/helpful` — Auth. `UPDATE SET helpful_count = helpful_count + 1`
- **SQL features**: Transactions (pool.connect/BEGIN/COMMIT/ROLLBACK), `FILTER(WHERE)` aggregates, `json_agg` with ORDER BY, `DISTINCT ON`, `NOT EXISTS` subqueries, window functions, parameterized queries

**Frontend — ProductDetail.jsx (Reviews tab):**
- Rating summary: average score, total count, verified count, visual star distribution bars (clickable to filter)
- Sort dropdown (newest/oldest/highest/lowest/most helpful)
- Review form: 5-star picker, title, comment, image upload (drag area + file picker, up to 5 images with thumbnails + remove), purchase-required/already-reviewed notices
- Review list: user avatar initial, verified purchase badge (✓ Verified Purchase), star display, title, comment, image thumbnails (click for lightbox), helpful button, edit/delete for owner, time display
- Pagination controls
- Lightbox overlay for full-size review images
- Also fixed: specs tab field mismatch (now reads JSONB directly), wishlist button wired to WishlistContext

**Frontend — Dashboard.jsx (My Reviews tab):**
- New "⭐ My Reviews" sidebar tab
- Review form with product selector dropdown (populated from eligible products), star rating, title, comment, image upload
- Existing reviews list with product info links, star display, images, edit/delete buttons
- Edit mode: pre-populates form with existing review data
- Image lightbox
**Effort:** 8 h

---

### E. ✅ Bugfix: Product catalogue crash — filters API property name mismatch
**File:** `backend/controllers/productController.js` (`getProductFilters`)
**Severity:** Critical — Products page crashed on load, catalogue completely broken
**Root cause:** The `getProductFilters` endpoint (Task A) returned brands as `{ name, count }` but the frontend filter sidebar (Task B) accessed `b.brand`. When facets loaded, `b.brand` was `undefined` → `undefined.toLowerCase()` threw a TypeError → React crashed the entire Products component.
**Secondary issue:** Categories were returned with `count` but the frontend sidebar read `cat.product_count`, causing category filter counts to render blank.
**Fix:**
- `brands` response: `{ name: r.name, count }` → `{ brand: r.name, count }` — matches frontend `b.brand` accessor
- `categories` response: `count` → `product_count` — matches frontend `cat.product_count` accessor
**Effort:** 0.25 h

---

### F. ✅ Bugfix: Navbar category links misaligned — wrong products shown
**File:** `frontend/src/components/Navbar.jsx` (`.nav-links-bar`)
**Severity:** High — clicking "Motherboards" in the top nav showed RAM/Memory products
**Root cause:** The `.nav-links-bar` at the bottom of Navbar had hardcoded `category=` IDs that assumed sequential ordering matching the display labels. But the actual DB `category_id` values don't follow that assumed order:
- "Motherboards" linked to `?category=3` → actually **Memory** (category_id 3)
- "Memory" linked to `?category=4` → actually **Storage** (category_id 4)
- "Storage" linked to `?category=5` → actually **Motherboards** (category_id 5)
**Why sidebar worked:** The sidebar filter in `Products.jsx` dynamically reads `category_id` from the `/api/products/filters` API — no hardcoded IDs.
**Fix:** Corrected the hardcoded IDs: Motherboards→5, Memory→3, Storage→4
**Effort:** 0.25 h

---

## 🟡 P3 — Medium Priority (Quality & Reliability)

### 15. ⬜ Frontend: React Error Boundaries  
**Effort:** 1 h

---

### 16. ⬜ Frontend: Client-side Form Validation  
**Effort:** 3 h

---

### 17. ⬜ Backend: Structured Logging (morgan + winston)  
**Effort:** 2 h

---

### 18. ✅ Environment Variable Validation on Startup  
Added JWT_SECRET check in `server.js` after `dotenv.config()`. Exits with clear error if missing.

---

### 19. ✅ Token Refresh / Session Expiry Handling  
Implemented in `api.js` response interceptor — on 401 from non-auth routes, auto-logout + redirect to `/login?session=expired`.

---

### 20. ⬜ Docker / docker-compose  
**Effort:** 3 h

---

### 21. ⬜ Backend: CORS Tighten for Production  
**Effort:** 0.5 h

---

## 🟢 P4 — Nice-to-Have (Polish & Extras)

### 22. ⬜ Unit & Integration Tests — **Effort:** 12 h  
### 23. ⬜ CI/CD Pipeline — **Effort:** 4 h  
### 24. ⬜ Product Comparison (side-by-side specs) — **Effort:** 5 h  
### 25. ⬜ Recently Viewed Products — **Effort:** 1.5 h  
### 26. ⬜ Image CDN (Cloudinary) — **Effort:** 3 h  
### 27. ⬜ SEO / Meta Tags — **Effort:** 2 h  
### 28. ⬜ Code Splitting (React.lazy) — **Effort:** 1.5 h  

---

## Revised Summary Table

| # | Task | Priority | Status | Effort |
|---|------|----------|--------|--------|
| 1 | Protected Route wrapper | 🔴 P1 | ✅ Done | 1 h |
| 2 | Complete `api.js` service layer | 🔴 P1 | ✅ Done | 2 h |
| 3 | Harden JWT secret | 🔴 P1 | ✅ Done | 0.5 h |
| 4 | Input validation (backend) | 🔴 P1 | ✅ Done | 4 h |
| 5 | Stripe payment integration | 🔴 P1 | ✅ Done | 8 h |
| 6 | Product search & filter (basic) | 🔴 P1 | ✅ Done | 3 h |
| **A** | **Advanced spec filtering + FTS + pagination** | **🔴 NEXT** | ✅ Done | **5 h** |
| **B** | **Enhanced filter UI + pagination controls** | **🔴 NEXT** | ✅ Done | **6 h** |
| **C** | **Seed rich product data (180 products)** | **🔴 NEXT** | ✅ Done | **3 h** |
| 7 | Pagination UI | 🟠 P2 | ✅ Merged into B | — |
| 8 | Transactional email notifications | 🟠 P2 | ✅ Done | 5 h |
| 9 | Frontend password reset flow | 🟠 P2 | ✅ Done | 4 h |
| 10 | Verify OrderDetail/Invoice auth | 🟠 P2 | ✅ Done | 0.5 h |
| 11 | Admin order management audit | 🟠 P2 | ✅ Done | 3 h |
| 11b | Admin product CRUD + JSONB specs | 🟠 P2 | ✅ Done | 6 h |
| 12 | Rate limiting | 🟠 P2 | ✅ Done | 1 h |
| 13 | Wishlist feature (full-stack) | 🟠 P2 | ✅ Done | 4 h |
| **D** | **Review System Overhaul (verified + images)** | **🟠 P2** | ✅ Done | **8 h** |
| 14 | Cart persist to backend | 🟠 P2 | ✅ Done | 3 h |
| **E** | **Bugfix: Filters API property name crash** | **🔴 BUG** | ✅ Fixed | **0.25 h** |
| **F** | **Bugfix: Navbar category ID misalignment** | **🟠 BUG** | ✅ Fixed | **0.25 h** |
| 15 | React Error Boundaries | 🟡 P3 | ⬜ | 1 h |
| 16 | Frontend form validation | 🟡 P3 | ⬜ | 3 h |
| 17 | Structured logging | 🟡 P3 | ⬜ | 2 h |
| 18 | Env var validation | 🟡 P3 | ✅ Done | 1 h |
| 19 | Token 401 handling | 🟡 P3 | ✅ Done | 1.5 h |
| 20 | Docker / compose | 🟡 P3 | ⬜ | 3 h |
| 21 | CORS tighten | 🟡 P3 | ⬜ | 0.5 h |
| 22–28 | P4 items (tests, CI/CD, compare, etc.) | 🟢 P4 | ⬜ | 29 h |

---

## Completion Statistics

| Tier | Done | Total | % |
|------|------|-------|---|
| 🔴 P1 — Critical blockers | 6/6 | 6 | **100%** |
| 🔴🟠 NEXT — Advanced filtering (A/B/C) | 3/3 | 3 | **100%** |
| 🟠 P2 — Core features (incl. D) | 10/10 | 10 | **100%** |
| 🔴🟠 Bugfixes (E/F) | 2/2 | 2 | **100%** |
| 🟡 P3 — Quality & reliability | 2/7 | 7 | 29% |
| 🟢 P4 — Polish & extras | 0/7 | 7 | 0% |
| **Overall** | **23/35** | **35** | **66%** |

**Completed effort:** ~65.5 h  
**All critical + core features: DONE**  
**All known bugs: FIXED**  
**Remaining P3:** ~9.5 h (error boundaries, form validation, logging, Docker, CORS)  
**Remaining P4:** ~29 h (tests, CI/CD, product comparison, recently viewed, CDN, SEO, code splitting)
