import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const CART_STORAGE_KEY = 'bsco_cart_items';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CartContext = createContext(null);

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.some((item) => !UUID_PATTERN.test(item?.productId))) {
      localStorage.removeItem(CART_STORAGE_KEY);
      return [];
    }
    return parsed.map((item) => ({ ...item, quantity: 1 }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart);
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [productsVersion, setProductsVersion] = useState(0);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const showToast = useCallback((message, subtext = 'Sepete eklendi', showAction = true) => {
    setToast({ message, subtext, showAction, visible: true });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev ? { ...prev, visible: false } : null));
    }, 1500);
  }, []);

  const addToCart = useCallback(
    (product, size, { showNotification = true } = {}) => {
      const availableStock = Number(product.stock?.[size] ?? 0);
      if (availableStock <= 0) {
        if (showNotification) {
          showToast(`${product.name} · Beden ${size}`, 'Bu beden tükendi', false);
        }
        return false;
      }

      let added = true;
      setItems((prev) => {
        const index = prev.findIndex(
          (item) => item.productId === product.id && item.size === size
        );
        if (index !== -1) {
          added = false;
          return prev;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            price: Number(product.discountPrice || product.price),
            imageUrl: product.imageUrl || '',
            size,
            quantity: 1,
            maxStock: availableStock,
            stock: product.stock || {},
          },
        ];
      });

      if (added) {
        if (showNotification) showToast('Sepete eklendi', `${product.name} · Beden ${size}`, true);
      } else {
        if (showNotification) {
          showToast(`${product.name} · Beden ${size}`, 'Bu ürün sepetinizde zaten var', true);
        }
      }
      return added;
    },
    [showToast]
  );

  const removeItem = useCallback((productId, size) => {
    setItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const notifyProductsChanged = useCallback(() => {
    try {
      localStorage.removeItem('bsco_products_cache');
    } catch {
      // Ignore storage errors.
    }
    setProductsVersion((v) => v + 1);
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const toggleCart = useCallback(() => setIsOpen((prev) => !prev), []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );
  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      totalAmount,
      isOpen,
      toast,
      productsVersion,
      addToCart,
      removeItem,
      clearCart,
      openCart,
      closeCart,
      toggleCart,
      showToast,
      notifyProductsChanged,
    }),
    [
      items,
      itemCount,
      totalAmount,
      isOpen,
      toast,
      productsVersion,
      addToCart,
      removeItem,
      clearCart,
      openCart,
      closeCart,
      toggleCart,
      showToast,
      notifyProductsChanged,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
