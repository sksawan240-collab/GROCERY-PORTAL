import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { CartState, Product } from '../types';
import { useAuth } from './AuthContext';

interface CartContextValue {
  cart: CartState;
  wishlistIds: string[];
  wishlistProducts: Product[];
  loading: boolean;
  itemCount: number;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: string, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
}

const emptyCart: CartState = {
  items: [],
  appliedCoupon: null,
  summary: {
    subtotal: 0,
    discountAmount: 0,
    taxAmount: 0,
    shippingFee: 0,
    totalAmount: 0,
    totalCarbonSavedKg: 0,
    freeShippingThreshold: 500,
  },
};

const CartContext = createContext<CartContextValue>({
  cart: emptyCart,
  wishlistIds: [],
  wishlistProducts: [],
  loading: false,
  itemCount: 0,
  refreshCart: async () => {},
  refreshWishlist: async () => {},
  addToCart: async () => {},
  updateQuantity: async () => {},
  removeFromCart: async () => {},
  applyCoupon: async () => {},
  removeCoupon: async () => {},
  clearCart: async () => {},
  toggleWishlist: async () => {},
});

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartState>(emptyCart);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart(emptyCart);
      return;
    }
    try {
      const { data } = await api.get('/cart');
      setCart(data.cart);
    } catch {
      // ignore
    }
  }, [user]);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setWishlistProducts([]);
      return;
    }
    try {
      const { data } = await api.get('/wishlist');
      setWishlistProducts(data.products || []);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
    refreshWishlist();
  }, [refreshCart, refreshWishlist]);

  const addToCart = async (productId: string, quantity = 1) => {
    if (!user) {
      toast.error('Please log in to add fresh items to your cart.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/cart/items', { productId, quantity });
      setCart(data.cart);
      toast.success('Added to your GreenCart!');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not add to cart';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    setLoading(true);
    try {
      const { data } = await api.put(`/cart/items/${productId}`, { quantity });
      setCart(data.cart);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Update failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const removeFromCart = async (productId: string) => {
    setLoading(true);
    try {
      const { data } = await api.delete(`/cart/items/${productId}`);
      setCart(data.cart);
      toast.success('Removed from cart');
    } finally {
      setLoading(false);
    }
  };

  const applyCoupon = async (code: string) => {
    try {
      const { data } = await api.post('/cart/apply-coupon', { code });
      setCart(data.cart);
      toast.success(data.message);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Invalid coupon';
      toast.error(msg);
    }
  };

  const removeCoupon = async () => {
    const { data } = await api.delete('/cart/coupon');
    setCart(data.cart);
    toast.success('Coupon removed');
  };

  const clearCart = async () => {
    const { data } = await api.delete('/cart');
    setCart(data.cart);
  };

  const toggleWishlist = async (productId: string) => {
    if (!user) {
      toast.error('Please log in to save favorites to your wishlist.');
      return;
    }
    try {
      const { data } = await api.post(`/wishlist/toggle/${productId}`);
      setWishlistProducts(data.products || []);
      toast.success(data.message);
    } catch {
      toast.error('Failed to update wishlist');
    }
  };

  const itemCount = cart.items.reduce((acc, item) => acc + item.quantity, 0);
  const wishlistIds = wishlistProducts.map((p) => p._id);

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlistIds,
        wishlistProducts,
        loading,
        itemCount,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateQuantity,
        removeFromCart,
        applyCoupon,
        removeCoupon,
        clearCart,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
