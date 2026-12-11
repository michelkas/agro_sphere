import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import apiAuth from '../services/apiAuth.jsx'
import useAuth from './useAuth.js'
import CommerceContext from './commerceContext.js'

function listFromResponse(data) {
  return Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : []
}

function messageFromError(error) {
  const payload = error?.response?.data
  if (typeof payload === 'string') return payload
  if (payload?.detail) return Array.isArray(payload.detail) ? payload.detail.join(' ') : payload.detail

  for (const value of Object.values(payload ?? {})) {
    if (typeof value === 'string') return value
    if (Array.isArray(value) && value.length) return value.join(' ')
  }
  return "L'opération n'a pas pu être effectuée. Réessayez."
}

export function CommerceProvider({ children }) {
  const { user } = useAuth()
  const [cart, setCart] = useState(null)
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState(null)
  const requestVersion = useRef(0)
  const toastTimer = useRef(null)

  const hasBuyerRole = user?.roles?.some((role) => role.name === 'buyer') ?? false
  const canShop = Boolean(user && hasBuyerRole && user.profile?.role?.name === 'buyer')

  const notify = useCallback((message, kind = 'success') => {
    setToast({ message, kind })
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3500)
  }, [])

  const refreshCommerce = useCallback(async () => {
    if (!canShop) {
      requestVersion.current += 1
      setCart(null)
      setFavorites([])
      setLoading(false)
      return
    }

    const version = ++requestVersion.current
    setLoading(true)
    try {
      const [cartResponse, favoriteResponse] = await Promise.all([
        apiAuth.get('/cart/'),
        apiAuth.get('/marketplace/favorites/'),
      ])
      if (version !== requestVersion.current) return
      setCart(cartResponse.data)
      setFavorites(listFromResponse(favoriteResponse.data))
    } catch (error) {
      if (version === requestVersion.current) {
        setCart(null)
        setFavorites([])
        notify(messageFromError(error), 'error')
      }
    } finally {
      if (version === requestVersion.current) setLoading(false)
    }
  }, [canShop, notify])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) refreshCommerce()
    })
    return () => {
      active = false
      requestVersion.current += 1
    }
  }, [refreshCommerce])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const runAction = useCallback(async (action, successMessage) => {
    if (!canShop) {
      const error = new Error("Activez votre compte acheteur pour utiliser le panier et les favoris.")
      notify(error.message, 'error')
      throw error
    }
    try {
      const result = await action()
      await refreshCommerce()
      if (successMessage) notify(successMessage)
      return result
    } catch (error) {
      notify(messageFromError(error), 'error')
      throw error
    }
  }, [canShop, notify, refreshCommerce])

  const addToCart = useCallback((articleId, quantity = 1) => runAction(
    () => apiAuth.post('/cart/items/', { article: articleId, quantity }),
    'Article ajouté au panier.',
  ), [runAction])

  const updateCartQuantity = useCallback((itemId, quantity) => runAction(
    () => apiAuth.patch(`/cart/items/${itemId}/`, { quantity }),
    'Quantité du panier mise à jour.',
  ), [runAction])

  const removeCartItem = useCallback((itemId) => runAction(
    () => apiAuth.delete(`/cart/items/${itemId}/`),
    'Article retiré du panier.',
  ), [runAction])

  const clearCart = useCallback(() => runAction(
    () => apiAuth.delete('/cart/'),
    'Votre panier a été vidé.',
  ), [runAction])

  const removeFavorite = useCallback((articleId) => runAction(
    () => apiAuth.delete(`/marketplace/favorites/${articleId}/`),
    'Article retiré des favoris.',
  ), [runAction])

  const toggleFavorite = useCallback((articleId) => {
    const exists = favorites.some((favorite) => String(favorite.article?.id) === String(articleId))
    return exists
      ? removeFavorite(articleId)
      : runAction(
        () => apiAuth.post('/marketplace/favorites/', { article_id: articleId }),
        'Article ajouté aux favoris.',
      )
  }, [favorites, removeFavorite, runAction])

  const favoriteIds = useMemo(
    () => new Set(favorites.map((favorite) => String(favorite.article?.id))),
    [favorites],
  )
  const value = useMemo(() => ({
    cart,
    cartItems: cart?.items ?? [],
    cartCount: cart?.item_count ?? 0,
    favorites,
    favoriteCount: favorites.length,
    isFavorite: (articleId) => favoriteIds.has(String(articleId)),
    canShop,
    loading,
    toast,
    notify,
    addToCart,
    updateCartQuantity,
    removeCartItem,
    clearCart,
    toggleFavorite,
    removeFavorite,
    refreshCommerce,
  }), [
    cart,
    favorites,
    favoriteIds,
    canShop,
    loading,
    toast,
    notify,
    addToCart,
    updateCartQuantity,
    removeCartItem,
    clearCart,
    toggleFavorite,
    removeFavorite,
    refreshCommerce,
  ])

  return (
    <CommerceContext.Provider value={value}>
      {children}
      {toast && (
        <div className={`agro-commerce-toast agro-commerce-toast--${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
          <i className={`bi ${toast.kind === 'error' ? 'bi-exclamation-circle' : 'bi-check-circle'}`} aria-hidden="true" />
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Fermer la notification">×</button>
        </div>
      )}
    </CommerceContext.Provider>
  )
}
