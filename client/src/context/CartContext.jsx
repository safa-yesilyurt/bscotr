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

export function CartProvider({ children, deferBrowserCart = false }) {
  const [items, setItems] = useState(() => deferBrowserCart ? [] : loadInitialCart());
  const itemsRef = useRef(items);
  const [cartRestored, setCartRestored] = useState(!deferBrowserCart);
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [productsVersion, setProductsVersion] = useState(0);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    if (!deferBrowserCart) return;
    const restoredItems = loadInitialCart();
    itemsRef.current = restoredItems;
    setItems(restoredItems);
    setCartRestored(true);
  }, [deferBrowserCart]);

  useEffect(() => {
    if (!cartRestored) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartRestored, items]);

  const showToast = useCallback((message, subtext = 'Sepete eklendi', showAction = true, variant = 'success') => {
    setToast({ message, subtext, showAction, variant, visible: true });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev ? { ...prev, visible: false } : null));
    }, 1500);
  }, []);

  const addToCart = useCallback(
    (product, size, { showNotification = true } = {}) => {
      const alreadyAdded = itemsRef.current.some(
        (item) => item.productId === product.id && item.size === size
      );
      if (alreadyAdded) {
        if (showNotification) {
          showToast('Seçtiğiniz beden sepetinizde mevcut', `${product.name} · Beden ${size}`, false, 'warning');
        }
        return false;
      }

      const availableStock = Number(product.stock?.[size] ?? 0);
      if (availableStock <= 0) {
        if (showNotification) {
          showToast(`${product.name} · Beden ${size}`, 'Bu beden tükendi', false, 'warning');
        }
        return false;
      }

      const nextItems = [
        ...itemsRef.current,
        {
          productId: product.id,
          name: product.name,
          price: Number(product.discountPrice || product.price),
          originalPrice: Number(product.price),
          discountPrice: product.discountPrice ? Number(product.discountPrice) : null,
          imageUrl: product.imageUrl || '',
          size,
          quantity: 1,
          maxStock: availableStock,
          stock: product.stock || {},
        },
      ];
      itemsRef.current = nextItems;
      setItems(nextItems);
      if (showNotification) showToast('Sepete eklendi', `${product.name} · Beden ${size}`, true);
      return true;
    },
    [showToast]
  );

  const removeItem = useCallback((productId, size) => {
    const nextItems = itemsRef.current.filter(
      (item) => !(item.productId === productId && item.size === size)
    );
    itemsRef.current = nextItems;
    setItems(nextItems);
  }, []);

  const clearCart = useCallback(() => {
    itemsRef.current = [];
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
  const originalTotalAmount = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.originalPrice ?? item.price)) * item.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      totalAmount,
      originalTotalAmount,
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
