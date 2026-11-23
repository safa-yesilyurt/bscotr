import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPurchase } from '../api/customer';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  BANK_TRANSFER_DETAILS,
  formatCurrency,
  getPaymentMethodLabel,
  getStatusLabel,
} from '../utils/format';

export default function CartDrawer() {
  const {
    items,
    totalAmount,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
    notifyProductsChanged,
  } = useCart();
  const { isAuthenticated, user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [orderResult, setOrderResult] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const isBankTransferOrder =
    (orderResult?.paymentMethod || paymentMethod) === 'BANK_TRANSFER';
  const panelRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) {
      setScrolled(false);
      setError('');
      setOrderResult(null);
    }
  }, [isOpen]);

  async function handleCheckout(e) {
    e.preventDefault();
    if (items.length === 0 || submitting) return;

    if (!isAuthenticated) {
      closeCart();
      navigate('/login', { state: { from: '/' } });
      return;
    }

    setSubmitting(true);
    setError('');
    setOrderResult(null);

    try {
      const payload = {
        paymentMethod,
        items: items.map((item) => ({
          productId: item.productId,
          size: item.size,
          quantity: item.quantity,
        })),
      };
      const saved = await createPurchase(payload);
      const subtotalAmount = totalAmount;
      const discountAmount = paymentMethod === 'BANK_TRANSFER'
        ? Number((subtotalAmount * 0.05).toFixed(2))
        : 0;
      const deliveryFeeAmount = paymentMethod === 'CASH_ON_DELIVERY' ? 99 : 0;
      setOrderResult({
        ...saved,
        paymentMethod: saved.paymentMethod || paymentMethod,
        subtotalAmount: saved.subtotalAmount ?? subtotalAmount,
        discountAmount: saved.discountAmount ?? discountAmount,
        deliveryFeeAmount: saved.deliveryFeeAmount ?? deliveryFeeAmount,
        total: saved.total ?? saved.totalAmount ?? subtotalAmount - discountAmount + deliveryFeeAmount,
      });
      clearCart();
      notifyProductsChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="cart-overlay" hidden={!isOpen} onClick={closeCart}></div>
      <aside
        ref={panelRef}
        className={`cart-panel${isOpen ? ' is-open' : ''}${scrolled ? ' is-scrolled' : ''}`}
        aria-label="Alışveriş sepeti"
        aria-hidden={!isOpen}
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 12)}
      >
        <div className="cart-header">
          <div>
            <p className="eyebrow">BSCO</p>
            <h2 id="cartTitle">Sepetin</h2>
          </div>
          <button
            className="close-cart"
            type="button"
            aria-label="Alışverişe devam et"
            onClick={closeCart}
          >
            <span aria-hidden="true">←</span>
            <span>Alışverişe devam et</span>
          </button>
        </div>

        <div className="cart-view">
          {orderResult && (
            <div className="order-success-box">
              <p className="eyebrow">Sipariş alındı</p>
              <h3>Sipariş #{String(orderResult.id).slice(0, 8)}</h3>
              <p>
                Ara toplam: <strong>{formatCurrency(orderResult.subtotalAmount)}</strong>
                {Number(orderResult.discountAmount) > 0 && (
                  <> · Havale indirimi: <strong>−{formatCurrency(orderResult.discountAmount)}</strong></>
                )}
                {Number(orderResult.deliveryFeeAmount) > 0 && (
                  <> · Kapıda ödeme ücreti: <strong>+{formatCurrency(orderResult.deliveryFeeAmount)}</strong></>
                )}
              </p>
              <p>
                Ödenecek tutar: <strong>{formatCurrency(orderResult.total)}</strong> · Durum:{' '}
                <strong>{getStatusLabel(orderResult.status)}</strong>
              </p>
              <p>Ödeme yöntemi: <strong>{getPaymentMethodLabel(orderResult.paymentMethod || paymentMethod)}</strong></p>
              {isBankTransferOrder && (
                <div className="transfer-payment-details">
                  <p className="eyebrow">Havale / EFT hesap bilgileri</p>
                  <p>Hesap sahibi: <strong>{BANK_TRANSFER_DETAILS.accountHolder}</strong></p>
                  <p>
                    IBAN: <strong className="transfer-iban">{BANK_TRANSFER_DETAILS.iban}</strong>
                  </p>
                  <p className="transfer-payment-notice">
                    Havale/EFT ile verilen siparişlerde ödemenin sipariş tarihinden itibaren 24 saat
                    içinde tamamlanması gerekmektedir. Bu süre içinde ödeme yapılmaması hâlinde
                    siparişiniz iptal edilecektir.
                  </p>
                </div>
              )}
              <Link
                to="/account?tab=orders"
                className="text-link"
                onClick={() => {
                  setOrderResult(null);
                  closeCart();
                }}
              >
                Siparişlerimi görüntüle <span>↗</span>
              </Link>
            </div>
          )}

          {items.length > 0 ? (
            <div className="cart-items">
              {items.map((item) => (
                <div className="cart-row" key={`${item.productId}-${item.size}`}>
                  <div className="cart-row-info">
                    <strong>{item.name}</strong>
                    <span>Beden {item.size}</span>
                    <div className="cart-qty-controls">
                      <button
                        type="button"
                        aria-label="Adet azalt"
                        disabled={item.quantity <= 1}
                        onClick={() => updateQuantity(item.productId, item.size, -1)}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Adet artır"
                        disabled={item.maxStock && item.quantity >= item.maxStock}
                        onClick={() => updateQuantity(item.productId, item.size, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <span className="cart-row-price">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                  <button
                    className="remove-item"
                    type="button"
                    aria-label={`${item.name} ürününü kaldır`}
                    onClick={() => removeItem(item.productId, item.size)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : (
            !orderResult && (
              <div className="empty-cart">
                Sepetinde henüz ürün yok.
                <br />
                <Link
                  to="/collection"
                  className="close-cart-link"
                  onClick={closeCart}
                >
                  Koleksiyona göz at ↘
                </Link>
              </div>
            )
          )}

          {items.length > 0 && <div className="cart-summary">
            <div>
              <span>Ara toplam</span>
              <strong className="cart-total">{formatCurrency(totalAmount)}</strong>
            </div>
            {paymentMethod === 'BANK_TRANSFER' && (
              <div className="cart-discount-row">
                <span>Havale indirimi (%5)</span>
                <strong>−{formatCurrency(totalAmount * 0.05)}</strong>
              </div>
            )}
            {paymentMethod === 'CASH_ON_DELIVERY' && (
              <div className="cart-delivery-fee-row">
                <span>Kapıda ödeme ücreti</span>
                <strong>+{formatCurrency(99)}</strong>
              </div>
            )}
            <div className="cart-payable-row">
              <span>Ödenecek tutar</span>
              <strong>
                {formatCurrency(
                  paymentMethod === 'BANK_TRANSFER'
                    ? totalAmount * 0.95
                    : totalAmount + (paymentMethod === 'CASH_ON_DELIVERY' ? 99 : 0)
                )}
              </strong>
            </div>
            <p>
              Ödeme ve teslimat bilgilerinizi gözden geçirin; siparişinizi güvenle tamamlayın.
            </p>
          </div>}
        </div>

        {items.length > 0 && (
          <form className="checkout-form" onSubmit={handleCheckout}>
            <p className="eyebrow">Teslimat bilgileri</p>
            <h2>Sipariş Özeti</h2>

            {isAuthenticated && user ? (
              <>
                <div className="checkout-profile-card">
                  <div>
                    <span>Alıcı</span>
                    <strong>
                      {user.firstName} {user.lastName}
                    </strong>
                  </div>
                  <div>
                    <span>Telefon</span>
                    <strong>{user.phone}</strong>
                  </div>
                  <div>
                    <span>E-posta</span>
                    <strong>{user.email}</strong>
                  </div>
                  <div>
                    <span>Teslimat Adresi</span>
                    <strong>
                      {[user.address, user.district, user.city, user.postalCode].filter(Boolean).join(', ')}
                    </strong>
                  </div>
                  <Link
                    to="/account"
                    className="inline-link"
                    onClick={closeCart}
                  >
                    Teslimat bilgilerini güncelle ↗
                  </Link>
                </div>

                <fieldset className="payment-methods">
                  <legend>Ödeme yöntemi seçin</legend>
                  <label className={`payment-option${paymentMethod === 'BANK_TRANSFER' ? ' is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="BANK_TRANSFER"
                      checked={paymentMethod === 'BANK_TRANSFER'}
                      onChange={() => setPaymentMethod('BANK_TRANSFER')}
                    />
                    <span>
                      <strong>Havale / EFT</strong>
                      <small>%5 indirim</small>
                    </span>
                  </label>
                  <label className={`payment-option${paymentMethod === 'CASH_ON_DELIVERY' ? ' is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="CASH_ON_DELIVERY"
                      checked={paymentMethod === 'CASH_ON_DELIVERY'}
                      onChange={() => setPaymentMethod('CASH_ON_DELIVERY')}
                    />
                    <span>
                      <strong>Kapıda ödeme</strong>
                      <small>+{formatCurrency(99)} hizmet bedeli</small>
                    </span>
                  </label>
                </fieldset>

                <p className="order-note">
                  Siparişinizi Hesabım &gt; Siparişlerim bölümünden takip edebilirsiniz.
                </p>

                <button
                  className="button button-dark"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? 'Sipariş oluşturuluyor...' : 'Siparişi tamamla'}{' '}
                  <span>↗</span>
                </button>
              </>
            ) : (
              <div className="checkout-auth-prompt">
                <p className="checkout-intro">
                  Siparişinizi tamamlayabilmek için hesabınıza giriş yapmanız veya yeni hesap oluşturmanız gerekir.
                </p>
                <div className="checkout-auth-actions">
                  <Link
                    to="/login"
                    className="button button-dark"
                    onClick={closeCart}
                  >
                    Giriş Yap <span>↗</span>
                  </Link>
                  <Link
                    to="/register"
                    className="button button-outline"
                    onClick={closeCart}
                  >
                    Kayıt Ol
                  </Link>
                </div>
              </div>
            )}

            {error && (
              <p className="checkout-status feedback-msg error" aria-live="polite">
                {error}
              </p>
            )}
          </form>
        )}
      </aside>
    </>
  );
}
