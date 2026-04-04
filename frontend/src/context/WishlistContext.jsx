import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { wishlistService } from '../services/api'

export const WishlistContext = createContext()

export const useWishlist = () => {
  const context = useContext(WishlistContext)
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider')
  }
  return context
}

export const WishlistProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth()
  const [wishlistIds, setWishlistIds] = useState(new Set())
  const [itemCount, setItemCount] = useState(0)
  const [loading, setLoading] = useState(false)

  // Fetch wishlist product IDs on auth change
  const fetchWishlistIds = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setWishlistIds(new Set())
      setItemCount(0)
      return
    }
    try {
      const response = await wishlistService.getWishlistIds()
      const ids = new Set(response.data.productIds)
      setWishlistIds(ids)
      setItemCount(ids.size)
    } catch (error) {
      console.error('Error fetching wishlist IDs:', error)
    }
  }, [isAuthenticated, user])

  useEffect(() => {
    fetchWishlistIds()
  }, [fetchWishlistIds])

  const isInWishlist = useCallback((productId) => {
    return wishlistIds.has(productId)
  }, [wishlistIds])

  const toggleItem = async (productId) => {
    if (!isAuthenticated) {
      return { needsAuth: true }
    }

    try {
      setLoading(true)
      const response = await wishlistService.toggle(productId)
      const { inWishlist, itemCount: newCount } = response.data

      setWishlistIds(prev => {
        const updated = new Set(prev)
        if (inWishlist) {
          updated.add(productId)
        } else {
          updated.delete(productId)
        }
        return updated
      })
      setItemCount(newCount)

      return response.data
    } catch (error) {
      console.error('Error toggling wishlist:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const removeItem = async (productId) => {
    try {
      setLoading(true)
      const response = await wishlistService.removeItem(productId)
      setWishlistIds(prev => {
        const updated = new Set(prev)
        updated.delete(productId)
        return updated
      })
      setItemCount(response.data.itemCount)
      return response.data
    } catch (error) {
      console.error('Error removing from wishlist:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const moveToCart = async (productId) => {
    try {
      setLoading(true)
      await wishlistService.moveToCart(productId)
      setWishlistIds(prev => {
        const updated = new Set(prev)
        updated.delete(productId)
        return updated
      })
      setItemCount(prev => Math.max(0, prev - 1))
      return true
    } catch (error) {
      console.error('Error moving to cart:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const clearAll = async () => {
    try {
      setLoading(true)
      await wishlistService.clear()
      setWishlistIds(new Set())
      setItemCount(0)
    } catch (error) {
      console.error('Error clearing wishlist:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  return (
    <WishlistContext.Provider value={{
      wishlistIds,
      itemCount,
      loading,
      isInWishlist,
      toggleItem,
      removeItem,
      moveToCart,
      clearAll,
      refresh: fetchWishlistIds
    }}>
      {children}
    </WishlistContext.Provider>
  )
}
