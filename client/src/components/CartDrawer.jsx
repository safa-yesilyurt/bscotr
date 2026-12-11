import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPurchase, validateDiscountCoupon } from '../api/customer';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  BANK_TRANSFER_DETAILS,
  formatCurrency,
  getPaymentMethodLabel,
  getStatusLabel,
} from '../utils/format';
import { normalizeCity, normalizeDistrict } from '../utils/contact';

function hasCompleteDeliveryAddress(user) {
  const city = user?.city?.trim() ? normalizeCity(user.city) : '';
  const district = city && user?.district?.trim()
    ? normalizeDistrict(city, user.district)
    : '';
  return Boolean(
    user?.address?.trim()
      && city
      && district
      && /^\d{5}$/.test(user?.postalCode?.trim() || ''),
  );
}

export default function CartDrawer() {
  const {
    items,
    totalAmount,
    isOpen,
    closeCart,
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
  const [discountCode, setDiscountCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponMessage, setCouponMessage] = useState(null);
  const deliveryAddressComplete = hasCompleteDeliveryAddress(user);
  const bankTransferDiscount = paymentMethod === 'BANK_TRANSFER'
    ? Number((totalAmount * 0.05).toFixed(2))
    : 0;
  const couponDiscount = appliedCoupon
    ? Math.min(
      Number((totalAmount * appliedCoupon.percent / 100).toFixed(2)),
      Math.max(0, Number((totalAmount - bankTransferDiscount).toFixed(2))),
    )
    : 0;
  const isBankTransferOrder =
    (orderResult?.paymentMethod || paymentMethod) === 'BANK_TRANSFER';
  const panelRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) {
      setScrolled(false);
      setError('');
      setOrderResult(null);
      setDiscountCode('');
      setAppliedCoupon(null);
      setCouponMessage(null);
    }
  }, [isOpen]);

  async function handleApplyCoupon() {
    const code = discountCode.trim().toUpperCase();
    if (!code || couponBusy) return;
    setCouponBusy(true);
    setAppliedCoupon(null);
    setCouponMessage(null);
    try {
      const validated = await validateDiscountCoupon(code);
      setAppliedCoupon({ code: validated.code || code, percent: Number(validated.percent) });
      setCouponMessage({
        type: 'success',
        text: `${validated.code || code} kodu eklendi · %${validated.percent} indirim`,
      });
    } catch (err) {
      setCouponMessage({ type: 'error', text: err.message });
    } finally {
      setCouponBusy(false);
    }
  }

  async function handleCheckout(e) {
    e.preventDefault();
    if (items.length === 0 || submitting) return;

    if (!isAuthenticated) {
      closeCart();
      navigate('/login');
      return;
    }

    if (!deliveryAddressComplete) return;

    setSubmitting(true);
    setError('');
    setOrderResult(null);

    try {
      const payload = {
        paymentMethod,
        discountCode: appliedCoupon?.code || '',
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
      const savedBankDiscount = saved.bankTransferDiscountAmount ?? discountAmount;
      const savedCouponDiscount = saved.couponDiscountAmount ?? couponDiscount;
      setOrderResult({
        ...saved,
        paymentMethod: saved.paymentMethod || paymentMethod,
        subtotalAmount: saved.subtotalAmount ?? subtotalAmount,
        bankTransferDiscountAmount: savedBankDiscount,
        couponDiscountAmount: savedCouponDiscount,
        discountAmount: saved.discountAmount ?? savedBankDiscount + savedCouponDiscount,
        total: saved.total ?? saved.totalAmount ?? subtotalAmount - savedBankDiscount - savedCouponDiscount,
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
        className={`cart-panel${isOpen ? ' is-open' : ''}${scrolled ? ' is-scrolled' : ''}${orderResult ? ' is-order-success' : ''}`}
        aria-label="Alışveriş sepeti"
        aria-hidden={!isOpen}
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 12)}
      >
        <div className="cart-header">
          <div>
            <p className="eyebrow">BSCO</p>
            <h2 id="cartTitle">{orderResult ? 'Siparişiniz' : 'Sepetin'}</h2>
          </div>
          <button
            className="close-cart"
            type="button"
            aria-label="Sepeti kapat"
            onClick={closeCart}
          >
            ×
          </button>
        </div>

        <div className="cart-view">
          {orderResult && (
            <div className="order-success-box">
              <p className="eyebrow">Sipariş alındı</p>
              <h3>Sipariş #{String(orderResult.id).slice(0, 8)}</h3>
              <p>
                Ara toplam: <strong>{formatCurrency(orderResult.subtotalAmount)}</strong>
                {Number(orderResult.bankTransferDiscountAmount) > 0 && (
                  <> · Havale indirimi: <strong>−{formatCurrency(orderResult.bankTransferDiscountAmount)}</strong></>
                )}
                {Number(orderResult.couponDiscountAmount) > 0 && (
                  <> · Kupon {orderResult.couponCode ? `(${orderResult.couponCode})` : ''}: <strong>−{formatCurrency(orderResult.couponDiscountAmount)}</strong></>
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
                  <p>
                    Açıklama: <strong>{String(orderResult.id).slice(0, 8)}</strong>
                  </p>
                  <p className="transfer-payment-notice">
                    Havale/EFT yaparken açıklama alanına yukarıdaki kısa kodu yazın. Ödeme sipariş
                    tarihinden itibaren 1 saat içinde tamamlanmazsa siparişiniz iptal edilir.
                  </p>
                </div>
              )}
              <Link
                to="/account?tab=orders"
                className="order-success-link"
                onClick={() => {
                  setOrderResult(null);
                  closeCart();
                }}
              >
                Siparişlerimi görüntüle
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
                    <span>Adet 1</span>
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
                  Koleksiyona göz at
                </Link>
              </div>
            )
          )}

          {items.length > 0 && <div className="cart-summary">
            <div>
              <span>Ara toplam</span>
              <strong className="cart-total">{formatCurrency(totalAmount)}</strong>
            </div>
            {bankTransferDiscount > 0 && (
              <div className="cart-discount-row">
                <span>Havale indirimi (%5)</span>
                <strong>−{formatCurrency(bankTransferDiscount)}</strong>
              </div>
            )}
            {appliedCoupon && couponDiscount > 0 && (
              <div className="cart-discount-row cart-coupon-discount">
                <span>Kupon indirimi · %{appliedCoupon.percent}</span>
                <strong>−{formatCurrency(couponDiscount)}</strong>
              </div>
            )}
            <div className="cart-payable-row">
              <span>Ödenecek tutar</span>
              <strong>{formatCurrency(totalAmount - bankTransferDiscount - couponDiscount)}</strong>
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
                  {deliveryAddressComplete ? (
                    <Link
                      to="/account?tab=profile"
                      className="inline-link"
                      onClick={closeCart}
                    >
                      Teslimat bilgilerini güncelle
                    </Link>
                  ) : null}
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
                  <div className="payment-option is-disabled" aria-disabled="true">
                    <span>
                      <strong>Kredi kartı</strong>
                      <small>Yakında eklenecektir</small>
                    </span>
                  </div>
                </fieldset>

                {!deliveryAddressComplete && (
                  <Link
                    to="/account?tab=profile"
                    className="checkout-address-required"
                    onClick={closeCart}
                  >
                    <span className="checkout-address-required-title">
                      Siparişi tamamlamak için teslimat adresinizi ekleyin
                    </span>
                    <span className="checkout-address-required-copy">
                      Açık adres, şehir, ilçe ve posta kodu bilgilerinizi profilinizden tamamlayın.
                    </span>
                  </Link>
                )}

                <div className="checkout-coupon">
                  <div className="checkout-coupon-heading">
                    <span className="checkout-coupon-icon" aria-hidden="true">%</span>
                    <div>
                      <strong>İndirim kodun var mı?</strong>
                      <small>Kuponunu ekle, indirimini hemen gör.</small>
                    </div>
                  </div>
                  <div className="checkout-coupon-entry">
                    <div className={`checkout-coupon-input${appliedCoupon ? ' is-applied' : ''}`}>
                      <input
                        type="text"
                        maxLength={40}
                        placeholder="İndirim kodunu yaz"
                        aria-label="İndirim kodu"
                        value={discountCode}
                        onChange={(event) => {
                          setDiscountCode(event.target.value.toUpperCase());
                          setAppliedCoupon(null);
                          setCouponMessage(null);
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      className="button button-dark"
                      disabled={couponBusy || !discountCode.trim()}
                      onClick={handleApplyCoupon}
                    >
                      {couponBusy ? 'Kontrol ediliyor…' : appliedCoupon ? 'Eklendi ✓' : 'Kuponu ekle'}
                    </button>
                  </div>
                  {couponMessage && (
                    <p className={`checkout-coupon-message is-${couponMessage.type}`} role="status">
                      {couponMessage.text}
                    </p>
                  )}
                </div>

                <button
                  className="button button-dark"
                  type="submit"
                  disabled={submitting || !deliveryAddressComplete}
                >
                  {submitting ? 'Sipariş oluşturuluyor...' : 'Siparişi tamamla'}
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
                    Giriş Yap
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
