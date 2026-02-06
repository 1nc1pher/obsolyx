# Obsolyx Project Workflow Example

This document provides a complete trace of how data flows between the frontend and backend when a user interacts with the application.

---

## Architecture Overview

```
┌─────────────────────┐         HTTP/REST API        ┌─────────────────────┐
│     FRONTEND        │  ◄──────────────────────►    │      BACKEND        │
│   (React + Vite)    │        (JSON Data)           │   (Express.js)      │
│   Port: 3000        │                              │   Port: 5000        │
└─────────────────────┘                              └─────────────────────┘
                                                              │
                                                              ▼
                                                     ┌─────────────────────┐
                                                     │     DATABASE        │
                                                     │   (PostgreSQL)      │
                                                     └─────────────────────┘
```

---

## Full Workflow Example: Fetching Products

Here's a complete trace of what happens when a user visits the **Products page**.

---

### Step 1: User Navigates to `/products`

When the user clicks on "Products" in the navigation, React Router loads the `Products.jsx` component.

**File:** `frontend/src/App.jsx`
```jsx
<Route path="products" element={<Products />} />
```

---

### Step 2: Component Mounts → Triggers API Call

When the `Products` component mounts, a `useEffect` hook triggers the data fetch.

**File:** `frontend/src/pages/Products.jsx`
```jsx
useEffect(() => {
  fetchProducts()
}, [filters])
```

This calls the `fetchProducts` function which makes an HTTP request:

```jsx
const fetchProducts = async () => {
  try {
    setLoading(true)
    const params = new URLSearchParams()
    
    if (filters.category) params.append('category', filters.category)
    if (filters.search) params.append('search', filters.search)
    if (filters.minPrice) params.append('minPrice', filters.minPrice)
    if (filters.maxPrice) params.append('maxPrice', filters.maxPrice)
    if (filters.sort) params.append('sort', filters.sort)
    
    const response = await api.get(`/products?${params.toString()}`)
    setProducts(response.data.products || response.data)
    setTotalProducts(response.data.total || response.data.length)
  } catch (error) {
    console.error('Error fetching products:', error)
  } finally {
    setLoading(false)
  }
}
```

---

### Step 3: Axios Sends HTTP Request

The `api.js` service module configures Axios to communicate with the backend.

**File:** `frontend/src/services/api.js`
```javascript
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 10000
})

export default api
```

**Request sent:**
```
GET http://localhost:5000/api/products?category=1&sort=newest
```

---

### Step 4: Express Router Receives Request

The Express server receives the request and routes it to the appropriate handler.

**File:** `backend/server.js`
```javascript
app.use('/api/products', productRoutes)
```

**File:** `backend/routes/productRoutes.js`
```javascript
import express from 'express'
import { getAllProducts } from '../controllers/productController.js'

const router = express.Router()

router.get('/', getAllProducts)

export default router
```

---

### Step 5: Controller Queries Database

The controller function processes the request, builds a dynamic SQL query, and executes it.

**File:** `backend/controllers/productController.js`
```javascript
import pool from '../config/database.js'

export const getAllProducts = async (req, res) => {
  try {
    const { category, brand, minPrice, maxPrice, search, sort, limit = 20, offset = 0 } = req.query
    
    let query = `
      SELECT p.*, c.name as category_name, 
             COALESCE(p.stock_quantity, 0) as stock_quantity,
             COALESCE(r.avg_rating, 0) as avg_rating,
             COALESCE(r.review_count, 0) as review_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN (
        SELECT product_id, AVG(rating)::numeric(2,1) as avg_rating, COUNT(*) as review_count
        FROM reviews GROUP BY product_id
      ) r ON p.product_id = r.product_id
      WHERE p.is_active = true
    `
    const params = []
    
    // Add dynamic filters
    if (category) {
      params.push(category)
      query += ` AND p.category_id = $${params.length}`
    }
    
    if (search) {
      params.push(`%${search}%`)
      query += ` AND (p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`
    }
    
    // Sorting
    switch (sort) {
      case 'price_asc':
        query += ' ORDER BY p.base_price ASC'
        break
      case 'price_desc':
        query += ' ORDER BY p.base_price DESC'
        break
      case 'newest':
      default:
        query += ' ORDER BY p.created_at DESC'
    }
    
    const result = await pool.query(query, params)
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching products', error: error.message })
  }
}
```

---

### Step 6: Database Connection

The database connection pool manages connections to PostgreSQL.

**File:** `backend/config/database.js`
```javascript
import pkg from 'pg'
const { Pool } = pkg

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'obsolyx',
  password: String(process.env.DB_PASSWORD || '1234'),
  port: parseInt(process.env.DB_PORT) || 5432
})

export default pool
```

**PostgreSQL returns rows like:**
```json
[
  {
    "product_id": 1,
    "name": "Vintage Radio",
    "base_price": 299.99,
    "category_name": "Electronics",
    "avg_rating": 4.5,
    "review_count": 12
  },
  {
    "product_id": 2,
    "name": "Retro Camera",
    "base_price": 450.00,
    "category_name": "Photography",
    "avg_rating": 4.8,
    "review_count": 8
  }
]
```

---

### Step 7: Controller Sends JSON Response

```javascript
res.json(result.rows)
```

**HTTP Response:**
```
HTTP/1.1 200 OK
Content-Type: application/json

[
  {"product_id": 1, "name": "Vintage Radio", ...},
  {"product_id": 2, "name": "Retro Camera", ...}
]
```

---

### Step 8: Frontend Receives & Updates State

Back in `Products.jsx`, the response is processed and React state is updated:

```jsx
const response = await api.get(`/products?${params.toString()}`)
setProducts(response.data.products || response.data)  // Updates React state
setTotalProducts(response.data.total || response.data.length)
```

---

### Step 9: React Re-renders UI

The component maps over the `products` array and renders `ProductCard` components:

```jsx
{products.map(product => (
  <ProductCard key={product.product_id} product={product} />
))}
```

---

## Visual Flow Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              USER BROWSER                                    │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │  Products Page (Products.jsx)                                           │ │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐                                   │ │
│  │  │ Product │ │ Product │ │ Product │  ← React renders ProductCards      │ │
│  │  │  Card   │ │  Card   │ │  Card   │                                   │ │
│  │  └─────────┘ └─────────┘ └─────────┘                                   │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                              ▲                                               │
│                              │ 8. setProducts(data)                          │
│                              │                                               │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │  api.js (Axios)                                                         │ │
│  │  api.get('/products') ────────────────────────────────┐                 │ │
│  └───────────────────────────────────────────────────────│─────────────────┘ │
└──────────────────────────────────────────────────────────│───────────────────┘
                                                           │
                        2. HTTP GET /api/products          │  7. JSON Response
                                                           ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                           BACKEND SERVER (Express)                           │
│                                                                              │
│  ┌────────────────┐    ┌─────────────────────┐    ┌───────────────────────┐ │
│  │  server.js     │───▶│  productRoutes.js   │───▶│ productController.js  │ │
│  │  Port 5000     │    │  GET /              │    │ getAllProducts()      │ │
│  └────────────────┘    └─────────────────────┘    └───────────┬───────────┘ │
│                                                               │              │
│                                                               ▼              │
│                                                   ┌───────────────────────┐ │
│                                                   │   database.js         │ │
│                                                   │   pool.query(SQL)     │ │
│                                                   └───────────┬───────────┘ │
└───────────────────────────────────────────────────────────────│──────────────┘
                                                                │
                                   4. SQL Query                 │  5. Result rows
                                                                ▼
                                               ┌────────────────────────────┐
                                               │      PostgreSQL DB         │
                                               │   Database: obsolyx        │
                                               │   ┌───────────────────┐    │
                                               │   │ products table    │    │
                                               │   │ categories table  │    │
                                               │   │ reviews table     │    │
                                               │   └───────────────────┘    │
                                               └────────────────────────────┘
```

---

## Summary Table

| Step | Location | File | Action |
|------|----------|------|--------|
| 1 | Browser | - | User navigates to `/products` |
| 2 | Frontend | `Products.jsx` | `useEffect` triggers `fetchProducts()` |
| 3 | Frontend | `api.js` | Axios sends `GET /api/products` |
| 4 | Backend | `productRoutes.js` | Routes to `getAllProducts` controller |
| 5 | Backend | `productController.js` | Builds SQL query with filters |
| 6 | Backend | `database.js` | Executes query on PostgreSQL |
| 7 | Backend | `productController.js` | Returns JSON response |
| 8 | Frontend | `Products.jsx` | Updates state with `setProducts()` |
| 9 | Frontend | React | Re-renders ProductCard components |

---

## Key Technologies

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | React | UI components & state management |
| Frontend | Vite | Build tool & dev server |
| Frontend | React Router | Client-side routing |
| Frontend | Axios | HTTP client for API calls |
| Backend | Node.js | JavaScript runtime |
| Backend | Express.js | Web framework |
| Backend | pg (node-postgres) | PostgreSQL client |
| Database | PostgreSQL | Relational database |

---

## Related Files

- **Frontend:**
  - `frontend/src/App.jsx` - Route definitions
  - `frontend/src/pages/Products.jsx` - Products page component
  - `frontend/src/services/api.js` - API service layer
  - `frontend/src/components/ProductCard.jsx` - Product card component

- **Backend:**
  - `backend/server.js` - Express server entry point
  - `backend/routes/productRoutes.js` - Product route definitions
  - `backend/controllers/productController.js` - Product business logic
  - `backend/config/database.js` - Database connection pool

- **Database:**
  - `backend/database/schema.sql` - Database schema definitions
