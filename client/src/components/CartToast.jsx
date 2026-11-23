import { useCart } from '../context/CartContext';

export default function CartToast() {
  const { toast, openCart } = useCart();

  if (!toast) return null;

  return (
    <div className={`cart-toast${toast.visible ? ' is-visible' : ''}`} role="status" aria-live="polite">
      <span className="toast-check">✓</span>
      <span className="toast-message">
        {toast.message}
        <small>{toast.subtext}</small>
      </span>
      {toast.showAction && (
        <button type="button" onClick={openCart}>
          Sepeti görüntüle
        </button>
      )}
    </div>
  );
}
