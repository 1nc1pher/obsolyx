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

  const [toastMessage, setToastMessage] = useState(null)

  const showToast = (message) => {
    setToastMessage(message)
    setTimeout(() => setToastMessage(null), 4000)
  }

  const normalizeCart = (rawCart) => {
    const items = Array.isArray(rawCart?.items) ? rawCart.items : []
    const totalAmount = Number(
      rawCart?.totalAmount ?? rawCart?.total_amount ??
      items.reduce((sum, item) => sum + (parseFloat(item.base_price || item.price || 0) * Number(item.quantity || 0)), 0)
    )

    return {
      ...rawCart,
      items,
      totalAmount,
      // Badge must show distinct cart items, not total quantity.
      itemCount: items.length
    }
  }

  const triggerFirstCartAddAnimation = (sourceRect) => {
    const safeRect = sourceRect
      ? {
          left: Number(sourceRect.left) || 0,
          top: Number(sourceRect.top) || 0,
          width: Number(sourceRect.width) || 0,
          height: Number(sourceRect.height) || 0
        }
      : null

    window.dispatchEvent(
      new CustomEvent('obsolyx:first-cart-add', {
        detail: { sourceRect: safeRect }
      })
    )
  }

  const fetchCart = async () => {
    if (!user) return
    try {
      setLoading(true)
      const cartRes = await api.get(`/cart/${user.id}`)
      const fetchedCart = cartRes.data
      setCart(normalizeCart(fetchedCart))
    } catch (error) {
      console.error('Error fetching cart:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchCart()
    } else {
      // Load from local storage for guest users
      try {
        const savedCart = localStorage.getItem('obsolyx-cart')
        if (savedCart) {
          setCart(normalizeCart(JSON.parse(savedCart)))
        }
      } catch (e) {
        localStorage.removeItem('obsolyx-cart')
      }
    }
  }, [isAuthenticated, user])

  const addToCart = async (product, quantity = 1, options = {}) => {
    const shouldAnimateFirstAdd = Number(cart.itemCount || 0) === 0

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
        await fetchCart()
        if (shouldAnimateFirstAdd) {
          triggerFirstCartAddAnimation(options.sourceRect)
        }
        showToast('Product added to cart successfully!')
        return { success: true, firstAddAnimated: shouldAnimateFirstAdd }
      } catch (error) {
        console.error('Error adding to cart:', error)
        console.error('Error response:', error.response?.data)
        const msg = error.response?.data?.message || 'Failed to add product to cart'
        showToast(msg)
        return { success: false, firstAddAnimated: false }
      }
    } else {
      // Guest cart
      let shouldTriggerAnimation = false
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
          itemCount: newItems.length
        }

        shouldTriggerAnimation = Number(prev.itemCount || 0) === 0 && newCart.itemCount > 0
        
        localStorage.setItem('obsolyx-cart', JSON.stringify(newCart))
        return newCart
      })

      if (shouldTriggerAnimation) {
        triggerFirstCartAddAnimation(options.sourceRect)
      }

      return { success: true, firstAddAnimated: shouldTriggerAnimation }
    }
  }

  const updateQuantity = async (cartItemId, quantity) => {
    if (isAuthenticated) {
      try {
        await api.put(`/cart/items/${cartItemId}`, { quantity })
        await fetchCart()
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
          itemCount: newItems.length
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
          itemCount: newItems.length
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
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: toastMessage.includes('Failed') ? '#f44336' : '#4caf50',
          color: 'white',
          padding: '16px 24px',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 9999,
          fontWeight: 'bold',
          transition: 'all 0.3s ease',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <span>{toastMessage}</span>
          <button 
            onClick={() => setToastMessage(null)}
            style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '18px' }}
          >×</button>
        </div>
      )}
      {children}
    </CartContext.Provider>
  )
}
