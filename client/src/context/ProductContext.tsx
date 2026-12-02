import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { Category, Product, StoreSettings } from '../types';

interface ProductContextValue {
  products: Product[];
  categories: Category[];
  settings: StoreSettings | null;
  loading: boolean;
  error: string | null;
  refreshProducts: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const ProductContext = createContext<ProductContextValue>({
  products: [],
  categories: [],
  settings: null,
  loading: true,
  error: null,
  refreshProducts: async () => {},
  refreshCategories: async () => {},
  refreshSettings: async () => {},
});

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshProducts = useCallback(async () => {
    try {
      const { data } = await api.get('/products', { params: { limit: 100 } });
      setProducts(data.products || []);
      setError(null);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Unable to connect to store database.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      const { data } = await api.get('/categories');
      setCategories(data.categories || []);
    } catch {
      // handled gracefully
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/settings');
      setSettings(data.settings);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    refreshProducts();
    refreshCategories();
    refreshSettings();

    // Real-time Socket.IO sync so Admin creations appear immediately without manual refresh
    const socket = getSocket();

    const onCreated = (newProduct: Product) => {
      if (!newProduct.isActive) return;
      setProducts((prev) => {
        if (prev.some((p) => p._id === newProduct._id)) return prev;
        return [newProduct, ...prev];
      });
      refreshCategories();
    };

    const onUpdated = (updated: Product) => {
      setProducts((prev) => {
        if (!updated.isActive) {
          return prev.filter((p) => p._id !== updated._id);
        }
        const exists = prev.some((p) => p._id === updated._id);
        if (!exists) return [updated, ...prev];
        return prev.map((p) => (p._id === updated._id ? updated : p));
      });
    };

    const onDeleted = ({ id }: { id: string }) => {
      setProducts((prev) => prev.filter((p) => p._id !== id));
      refreshCategories();
    };

    const onCatUpdated = () => {
      refreshCategories();
    };

    socket.on('product:created', onCreated);
    socket.on('product:updated', onUpdated);
    socket.on('product:deleted', onDeleted);
    socket.on('category:updated', onCatUpdated);

    // Periodic silent polling every 12 seconds as a resilient fallback
    const interval = setInterval(() => {
      refreshProducts();
    }, 12000);

    return () => {
      socket.off('product:created', onCreated);
      socket.off('product:updated', onUpdated);
      socket.off('product:deleted', onDeleted);
      socket.off('category:updated', onCatUpdated);
      clearInterval(interval);
    };
  }, [refreshProducts, refreshCategories, refreshSettings]);

  return (
    <ProductContext.Provider
      value={{
        products,
        categories,
        settings,
        loading,
        error,
        refreshProducts,
        refreshCategories,
        refreshSettings,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => useContext(ProductContext);
