<<<<<<< HEAD
# Obsolyx - PC Parts Store

A modern e-commerce platform for selling PC parts and components.

## Project Structure

```
Obsolyx/
├── frontend/          # React frontend with React Router
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   └── services/      # API services
│   ├── package.json
│   └── vite.config.js
│
└── backend/           # Express backend with PostgreSQL
    ├── config/        # Database configuration
    ├── controllers/   # Request handlers
    ├── routes/        # API routes
    ├── middleware/    # Custom middleware
    └── server.js
```

## Tech Stack

### Frontend
- **React** - UI library
- **React Router** - Client-side routing
- **Vite** - Build tool
- **Axios** - HTTP client

### Backend
- **Express** - Node.js web framework
- **PostgreSQL** - Database
- **JWT** - Authentication
- **bcryptjs** - Password hashing

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

### Installation

#### 1. Clone the repository
```bash
cd Obsolyx
```

#### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

Update the `.env` file with your PostgreSQL credentials:
```
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=obsolyx
```

Initialize the database:
```bash
node config/initDb.js
```

Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

#### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

Start the frontend development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## API Endpoints

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create new product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Orders
- `POST /api/orders` - Create new order
- `GET /api/orders/:id` - Get order by ID
- `GET /api/orders/user/:userId` - Get user's orders

### Users
- `POST /api/users/register` - Register new user
- `POST /api/users/login` - Login user

## Database Schema

### Users
- id, username, email, password, created_at

### Products
- id, name, description, category, price, stock_quantity, image_url, created_at, updated_at

### Orders
- id, user_id, total_amount, status, shipping_address, created_at, updated_at

### Order Items
- id, order_id, product_id, quantity, price, created_at

## Features

- ✅ User authentication (register/login)
- ✅ Product catalog with categories
- ✅ Shopping cart functionality
- ✅ Order management
- ✅ Inventory tracking
- ✅ RESTful API
- ✅ Responsive design structure

## Development

To run both frontend and backend concurrently, open two terminal windows:

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

## License

ISC
=======
# Obsolyx
kothin_push_1 (26-1-26)
>>>>>>> a86bc7e462ba20ab1e5094b9d1677b7bc14bcbad
