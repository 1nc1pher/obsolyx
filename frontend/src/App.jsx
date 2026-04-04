import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { WishlistProvider } from './context/WishlistContext'
import { DialogProvider } from './context/DialogContext'
import Layout from './components/Layout'
import { ProtectedRoute, AdminRoute, DeliveryRoute, BuyerRoute } from './components/ProtectedRoute'
import Home from './pages/Home'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Dashboard from './pages/Dashboard'
import DeliveryDashboard from './pages/DeliveryDashboard'
import Admin from './pages/Admin'
import Orders from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import Invoice from './pages/Invoice'
import Wishlist from './pages/Wishlist'
import About from './pages/About'
import Contact from './pages/Contact'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import AcceptInvite from './pages/AcceptInvite'
import NotFound from './pages/NotFound'

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DialogProvider>
          <CartProvider>
            <WishlistProvider>
              <Router>
                <Routes>
                  <Route path="/" element={<Layout />}>
                  {/* Public */}
                  <Route index element={<Home />} />
                  <Route path="products" element={<Products />} />
                  <Route path="products/:id" element={<ProductDetail />} />
                  <Route path="cart" element={<Cart />} />
                  <Route path="login" element={<Login />} />
                  <Route path="register" element={<Register />} />
                  <Route path="about" element={<About />} />
                  <Route path="contact" element={<Contact />} />
                  <Route path="forgot-password" element={<ForgotPassword />} />
                  <Route path="reset-password" element={<ResetPassword />} />
                  <Route path="accept-invite" element={<AcceptInvite />} />

                  {/* Auth-required */}
                  <Route path="checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
                  <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                  <Route path="dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                  <Route path="delivery-dashboard" element={<DeliveryRoute><DeliveryDashboard /></DeliveryRoute>} />
                  <Route path="orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
                  <Route path="orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
                  <Route path="invoice/:id" element={<ProtectedRoute><Invoice /></ProtectedRoute>} />
                  <Route path="wishlist" element={<BuyerRoute><Wishlist /></BuyerRoute>} />

                  {/* Admin-only */}
                  <Route path="admin" element={<AdminRoute><Admin /></AdminRoute>} />

                  <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </Router>
            </WishlistProvider>
          </CartProvider>
        </DialogProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
