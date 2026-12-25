import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  item_count: 0,
  original_subtotal: '0.00',
  product_discount: '0.00',
  subtotal: '0.00',
  shipping_fee: '0.00',
  free_shipping_threshold: 4999,
  total: '0.00',
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const fetchCart = useCallback(async () => {
    try {
      const res = await api.get('/cart/');
      setCart(res.data);
    } catch {
      setCart(EMPTY_CART);
    }
  }, []);

  const fetchWishlist = useCallback(async () => {
    if (!user) {
      setWishlistIds([]);
      return;
    }
    try {
      const res = await api.get('/cart/wishlist/');
      setWishlistIds(res.data.map((item) => item.product.id));
    } catch {
      setWishlistIds([]);
    }
  }, [user]);

  useEffect(() => {
    fetchCart();
    fetchWishlist();
  }, [fetchCart, fetchWishlist]);

  const addToCart = async (variantId, quantity = 1, openDrawer = true) => {
    const res = await api.post('/cart/items/', { variant_id: variantId, quantity });
    setCart(res.data);
    if (openDrawer) setDrawerOpen(true);
    return res.data;
  };

  const updateCartItem = async (itemId, payload) => {
    const res = await api.patch(`/cart/items/${itemId}/`, payload);
    setCart(res.data);
    return res.data;
  };

  const removeCartItem = async (itemId) => {
    const res = await api.delete(`/cart/items/${itemId}/`);
    setCart(res.data);
    return res.data;
  };

  const clearCart = async () => {
    const res = await api.post('/cart/clear/');
    setCart(res.data);
  };

  const toggleWishlist = async (productId) => {
    const res = await api.post('/cart/wishlist/toggle/', { product_id: productId });
    setWishlistIds((prev) =>
      res.data.wishlisted ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)
    );
    return res.data.wishlisted;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlistIds,
        drawerOpen,
        setDrawerOpen,
        fetchCart,
        fetchWishlist,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
