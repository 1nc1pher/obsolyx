import { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import api from '../services/api'

export const CartContext = createContext()

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}

export const CartProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth()
  const [cart, setCart] = useState({ items: [], totalAmount: 0, itemCount: 0 })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchCart()
    } else {
      // Load from local storage for guest users
      try {
        const savedCart = localStorage.getItem('obsolyx-cart')
        if (savedCart) {
          setCart(JSON.parse(savedCart))
        }
      } catch (e) {
        localStorage.removeItem('obsolyx-cart')
      }
    }
  }, [isAuthenticated, user])

  const fetchCart = async () => {
    if (!user) return
    try {
      setLoading(true)
      const response = await api.get(`/cart/${user.id}`)
      setCart(response.data)
    } catch (error) {
      console.error('Error fetching cart:', error)
    } finally {
      setLoading(false)
    }
  }

  const addToCart = async (product, quantity = 1) => {
    if (isAuthenticated && user) {
      try {
        console.log('Adding to cart:', { product, quantity })
        console.log('User ID:', user.id)
        console.log('Product ID:', product.product_id)
        
        const response = await api.post(`/cart/${user.id}/items`, {
          product_id: product.product_id,
          quantity
        })
        console.log('Add to cart response:', response.data)
        fetchCart()
        alert('Product added to cart successfully!')
      } catch (error) {
        console.error('Error adding to cart:', error)
        console.error('Error response:', error.response?.data)
        alert(error.response?.data?.message || 'Failed to add product to cart')
      }
    } else {
      // Guest cart
      setCart(prev => {
        const existingItem = prev.items.find(item => item.product_id === product.product_id)
        let newItems
        
        if (existingItem) {
          newItems = prev.items.map(item =>
            item.product_id === product.product_id
              ? { ...item, quantity: item.quantity + quantity }
              : item
          )
        } else {
          newItems = [...prev.items, { ...product, quantity }]
        }
        
        const newCart = {
          items: newItems,
          totalAmount: newItems.reduce((sum, item) => sum + (parseFloat(item.base_price) * item.quantity), 0),
          itemCount: newItems.reduce((sum, item) => sum + item.quantity, 0)
        }
        
        localStorage.setItem('obsolyx-cart', JSON.stringify(newCart))
        return newCart
      })
    }
  }

  const updateQuantity = async (cartItemId, quantity) => {
    if (isAuthenticated) {
      try {
        await api.put(`/cart/items/${cartItemId}`, { quantity })
        fetchCart()
      } catch (error) {
        console.error('Error updating cart:', error)
      }
    } else {
      setCart(prev => {
        const newItems = quantity > 0
          ? prev.items.map(item =>
              item.cart_item_id === cartItemId ? { ...item, quantity } : item
            )
          : prev.items.filter(item => item.cart_item_id !== cartItemId)
        
        const newCart = {
          items: newItems,
          totalAmount: newItems.reduce((sum, item) => sum + (parseFloat(item.base_price) * item.quantity), 0),
          itemCount: newItems.reduce((sum, item) => sum + item.quantity, 0)
        }
        
        localStorage.setItem('obsolyx-cart', JSON.stringify(newCart))
        return newCart
      })
    }
  }

  const removeFromCart = async (cartItemId) => {
    if (isAuthenticated) {
      try {
        await api.delete(`/cart/items/${cartItemId}`)
        fetchCart()
      } catch (error) {
        console.error('Error removing from cart:', error)
      }
    } else {
      setCart(prev => {
        const newItems = prev.items.filter(item => item.cart_item_id !== cartItemId)
        const newCart = {
          items: newItems,
          totalAmount: newItems.reduce((sum, item) => sum + (parseFloat(item.base_price) * item.quantity), 0),
          itemCount: newItems.reduce((sum, item) => sum + item.quantity, 0)
        }
        localStorage.setItem('obsolyx-cart', JSON.stringify(newCart))
        return newCart
      })
    }
  }

  const clearCart = async () => {
    if (isAuthenticated && user) {
      try {
        await api.delete(`/cart/${user.user_id}/clear`)
        setCart({ items: [], totalAmount: 0, itemCount: 0 })
      } catch (error) {
        console.error('Error clearing cart:', error)
      }
    } else {
      setCart({ items: [], totalAmount: 0, itemCount: 0 })
      localStorage.removeItem('obsolyx-cart')
    }
  }

  return (
    <CartContext.Provider value={{ 
      cart: cart.items, 
      cartTotal: cart.totalAmount,
      itemCount: cart.itemCount,
      loading, 
      addToCart, 
      updateQuantity, 
      removeFromCart, 
      clearCart,
      fetchCart 
    }}>
      {children}
    </CartContext.Provider>
  )
}
