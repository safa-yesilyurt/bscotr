import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPurchase, validateDiscountCoupon } from '../api/customer';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  BANK_TRANSFER_DETAILS,
  formatCurrency,
  getPaymentMethodLabel,
  getStatusLabel,
} from '../utils/format';
import {
  getDistricts,
  normalizeCity,
  normalizeDistrict,
  TURKISH_CITIES,
} from '../utils/contact';
import SearchableSelect from './SearchableSelect';
import PhoneInput, { isValidPhoneNumber, normalizePhoneNumber } from './PhoneInput';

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

function normalizeCouponCode(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ıİ]/g, 'I')
    .replace(/[ğĞ]/g, 'G')
    .replace(/[üÜ]/g, 'U')
    .replace(/[şŞ]/g, 'S')
    .replace(/[öÖ]/g, 'O')
    .replace(/[çÇ]/g, 'C')
    .replace(/\s+/g, '')
    .toUpperCase();
}

export default function CartDrawer() {
  const {
    items,
    totalAmount,
    originalTotalAmount,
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
  const [paymentMethod, setPaymentMethod] = useState('');
  const [checkoutStep, setCheckoutStep] = useState('cart');
  const [guestDetails, setGuestDetails] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    postalCode: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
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
  const scrollToFieldErrorsRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      setScrolled(false);
      setError('');
      setFieldErrors({});
      setOrderResult(null);
      setDiscountCode('');
      setAppliedCoupon(null);
      setCouponMessage(null);
      setCheckoutStep('cart');
      setPaymentMethod('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!scrollToFieldErrorsRef.current || Object.keys(fieldErrors).length === 0) return;
    scrollToFieldErrorsRef.current = false;
    panelRef.current
      ?.querySelector('.guest-checkout-page [aria-invalid="true"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [fieldErrors]);

  function updateGuestField(field, value) {
    setGuestDetails((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleApplyCoupon() {
    const code = normalizeCouponCode(discountCode);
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
    if (isAuthenticated && !deliveryAddressComplete) return;
    const guestPhone = isAuthenticated ? '' : normalizePhoneNumber(guestDetails.phone);
    if (!isAuthenticated && guestPhone !== guestDetails.phone) {
      setGuestDetails((current) => ({ ...current, phone: guestPhone }));
    }
    if (!isAuthenticated) {
      const nextFieldErrors = {};
      if (!guestDetails.firstName.trim()) nextFieldErrors.firstName = 'Adınızı girin.';
      if (!guestDetails.lastName.trim()) nextFieldErrors.lastName = 'Soyadınızı girin.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(guestDetails.email.trim())) {
        nextFieldErrors.email = 'Geçerli bir e-posta adresi girin.';
      }
      if (!isValidPhoneNumber(guestPhone)) {
        nextFieldErrors.phone = 'Geçerli bir telefon numarası girin.';
      }
      const normalizedGuestCity = normalizeCity(guestDetails.city);
      if (!normalizedGuestCity) {
        nextFieldErrors.city = 'Listeden şehir seçin.';
      }
      if (!normalizeDistrict(normalizedGuestCity, guestDetails.district)) {
        nextFieldErrors.district = 'Seçtiğiniz şehre ait bir ilçe seçin.';
      }
      if (!guestDetails.address.trim()) nextFieldErrors.address = 'Açık adresinizi girin.';
      if (!/^\d{5}$/.test(guestDetails.postalCode.trim())) {
        nextFieldErrors.postalCode = 'Posta kodu 5 rakamdan oluşmalıdır.';
      }
      scrollToFieldErrorsRef.current = Object.keys(nextFieldErrors).length > 0;
      setFieldErrors(nextFieldErrors);
      if (Object.keys(nextFieldErrors).length > 0) {
        setError('');
        return;
      }
    }
    if (!paymentMethod) {
      setError('Lütfen ödeme yöntemi seçin.');
      return;
    }

    setSubmitting(true);
    setError('');
    setOrderResult(null);

    try {
      const payload = {
        paymentMethod,
        discountCode: appliedCoupon?.code || '',
        guestDetails: isAuthenticated ? null : {
          firstName: guestDetails.firstName.trim(),
          lastName: guestDetails.lastName.trim(),
          email: guestDetails.email.trim(),
          phone: guestPhone,
          address: guestDetails.address.trim(),
          city: normalizeCity(guestDetails.city),
          district: normalizeDistrict(normalizeCity(guestDetails.city), guestDetails.district),
          postalCode: guestDetails.postalCode.trim(),
        },
        items: items.map((item) => ({
          productId: item.productId,
          size: item.size,
          quantity: item.quantity,
        })),
      };
      const saved = await createPurchase(payload, isAuthenticated);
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
      <div
        className={`cart-overlay${isOpen ? ' is-open' : ''}`}
        aria-hidden={!isOpen}
        onClick={closeCart}
      />
      <aside
        ref={panelRef}
        className={`cart-panel${isOpen ? ' is-open' : ''}${scrolled ? ' is-scrolled' : ''}${orderResult ? ' is-order-success' : ''}`}
        aria-label="Alışveriş sepeti"
        aria-hidden={!isOpen}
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

        <div className="cart-scroll-content" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 12)}>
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
              {isAuthenticated ? (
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
              ) : (
                <>
                  <div className="order-shipment-note" role="status">
                    <span className="order-shipment-note-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path d="M3.5 7.5h11v10h-11zM14.5 11h3.2l2.8 3v3.5h-6z" />
                        <circle cx="7.5" cy="18" r="1.7" />
                        <circle cx="17.5" cy="18" r="1.7" />
                        <path d="M6.5 10.5h5M16 13.5h2.3" />
                      </svg>
                    </span>
                    <div>
                      <span className="order-shipment-note-eyebrow">KARGO BİLGİLENDİRMESİ</span>
                      <strong>Sipariş takibi</strong>
                      <p>Siparişiniz kargoya verildiğinde takip numaranız e-posta adresinize gönderilecektir.</p>
                    </div>
                  </div>
                  <Link
                    to="/collection"
                    className="order-success-link order-continue-shopping"
                    onClick={() => {
                      setOrderResult(null);
                      closeCart();
                    }}
                  >
                    Alışverişe devam et
                  </Link>
                </>
              )}
            </div>
          )}

          {items.length > 0 && (
            !(!isAuthenticated && checkoutStep === 'details') ? (
              <div className="cart-items">
                {items.map((item) => (
                  <div className="cart-row" key={`${item.productId}-${item.size}`}>
                    <div className="cart-row-info">
                      <strong>{item.name}</strong>
                      <span>Beden {item.size}</span>
                      <span>Adet 1</span>
                    </div>
                    <span className="cart-row-price">
                      {Number(item.originalPrice) > Number(item.price) ? (
                        <span className="cart-row-price-discount">
                          <del>{formatCurrency(item.originalPrice * item.quantity)}</del>
                          <strong>{formatCurrency(item.price * item.quantity)}</strong>
                          <small>İndirimli ürün</small>
                        </span>
                      ) : formatCurrency(item.price * item.quantity)}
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
            ) : null
          )}

          {items.length > 0 && checkoutStep !== 'details' && <div className="cart-summary">
            <div>
              <span>Ara toplam</span>
              <strong className="cart-total">{formatCurrency(originalTotalAmount)}</strong>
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
            {items.filter((item) => Number(item.originalPrice) > Number(item.price)).map((item) => {
              const productDiscount = (Number(item.originalPrice) - Number(item.price)) * item.quantity;
              return (
                <div className="cart-discount-row cart-product-discount" key={`product-${item.productId}-${item.size}`}>
                  <span>{item.name} · Ürün indirimi</span>
                  <strong>−{formatCurrency(productDiscount)}</strong>
                </div>
              );
            })}
            <div className="cart-payable-row">
              <span>Ödenecek tutar</span>
              <strong>{formatCurrency(totalAmount - bankTransferDiscount - couponDiscount)}</strong>
            </div>
            <p>
              Ödeme ve teslimat bilgilerinizi gözden geçirin; siparişinizi güvenle tamamlayın.
            </p>
          </div>}
          </div>

          {!orderResult && items.length === 0 && (
            <div className="empty-cart">
              <p className="eyebrow">Sepetiniz şu an boş</p>
              <p>Size özel tasarımları keşfedin, beğendiklerinizi sepetinize ekleyin.</p>
              <Link
                to="/collection"
                className="button button-dark empty-cart-continue"
                onClick={closeCart}
              >
                Alışverişe devam et
              </Link>
            </div>
          )}

          {items.length > 0 && (
            <form className={`checkout-form${!isAuthenticated ? ' guest-checkout-form' : ''}`} onSubmit={handleCheckout} noValidate>
            {isAuthenticated && (
              <>
                <p className="eyebrow">Teslimat bilgileri</p>
                <h2>Sipariş Özeti</h2>
              </>
            )}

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
                      <small>%5 indirim kazan</small>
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
                          setDiscountCode(normalizeCouponCode(event.target.value));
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
                  className="button button-dark guest-place-order"
                  type="submit"
                  disabled={submitting || !deliveryAddressComplete || !paymentMethod}
                >
                  <span>{submitting ? 'Sipariş oluşturuluyor...' : 'Siparişi tamamla'}</span>
                  {!submitting && <span className="guest-place-order-arrow" aria-hidden="true">→</span>}
                </button>
                {!paymentMethod && (
                  <p className="payment-selection-hint" role="alert">Lütfen ödeme yöntemi seçin</p>
                )}
              </>
            ) : (
              <div className="checkout-auth-prompt">
                {checkoutStep === 'cart' ? (
                  <>
                    <div className="checkout-auth-actions">
                      <Link to="/login" className="button button-dark" onClick={closeCart}>Giriş yap</Link>
                      <Link to="/register" className="button button-outline" onClick={closeCart}>Kayıt ol</Link>
                    </div>
                    <div className="checkout-auth-divider"><span>veya</span></div>
                    <button
                      type="button"
                      className="guest-checkout-toggle guest-checkout-primary"
                      onClick={() => {
                        setCheckoutStep('details');
                      }}
                    >
                      Üye olmadan sipariş ver
                    </button>
                  </>
                ) : (
                  <div className="guest-checkout-page">
                    <p className="eyebrow">Teslimat bilgileri</p>
                    <h2>Sipariş Özeti</h2>
                    <button type="button" className="checkout-back-link" onClick={() => setCheckoutStep('cart')}>
                      <span aria-hidden="true">←</span> Sepete dön
                    </button>
                    <div className="guest-checkout-fields">
                      <div className="checkout-field-grid">
                        <label>Ad
                          <input value={guestDetails.firstName} maxLength={100} aria-invalid={Boolean(fieldErrors.firstName)} onChange={(event) => updateGuestField('firstName', event.target.value)} />
                          {fieldErrors.firstName && <span className="field-error" role="alert">{fieldErrors.firstName}</span>}
                        </label>
                        <label>Soyad
                          <input value={guestDetails.lastName} maxLength={100} aria-invalid={Boolean(fieldErrors.lastName)} onChange={(event) => updateGuestField('lastName', event.target.value)} />
                          {fieldErrors.lastName && <span className="field-error" role="alert">{fieldErrors.lastName}</span>}
                        </label>
                      </div>
                      <label>E-posta
                        <input type="email" value={guestDetails.email} maxLength={320} aria-invalid={Boolean(fieldErrors.email)} onChange={(event) => updateGuestField('email', event.target.value)} />
                        {fieldErrors.email && <span className="field-error" role="alert">{fieldErrors.email}</span>}
                      </label>
                      <div className="form-field">
                        <label>Telefon</label>
                        <PhoneInput value={guestDetails.phone} invalid={Boolean(fieldErrors.phone)} onChange={(phone) => updateGuestField('phone', phone)} />
                        {fieldErrors.phone && <p className="field-error" role="alert">{fieldErrors.phone}</p>}
                      </div>
                      <label>Açık adres
                        <textarea rows="3" value={guestDetails.address} maxLength={500} aria-invalid={Boolean(fieldErrors.address)} onChange={(event) => updateGuestField('address', event.target.value)} />
                        {fieldErrors.address && <span className="field-error" role="alert">{fieldErrors.address}</span>}
                      </label>
                      <div className="checkout-field-grid">
                        <div className="form-field">
                          <SearchableSelect
                            label="Şehir"
                            value={guestDetails.city}
                            options={TURKISH_CITIES}
                            placeholder="Şehir seçin..."
                            error={fieldErrors.city}
                            onChange={(city) => {
                              updateGuestField('city', city);
                              updateGuestField('district', '');
                            }}
                          />
                        </div>
                        <div className="form-field">
                          <SearchableSelect
                            label="İlçe"
                            value={guestDetails.district}
                            options={getDistricts(guestDetails.city)}
                            placeholder={guestDetails.city ? 'İlçe seçin...' : 'Önce şehir seçin'}
                            error={fieldErrors.district}
                            disabled={!normalizeCity(guestDetails.city)}
                            onChange={(district) => updateGuestField('district', district)}
                          />
                        </div>
                      </div>
                      <label>Posta kodu
                        <input value={guestDetails.postalCode} inputMode="numeric" maxLength={5} aria-invalid={Boolean(fieldErrors.postalCode)} onChange={(event) => updateGuestField('postalCode', event.target.value.replace(/\D/g, '').slice(0, 5))} />
                        {fieldErrors.postalCode && <span className="field-error" role="alert">{fieldErrors.postalCode}</span>}
                      </label>
                    </div>
                    <fieldset className="payment-methods">
                      <legend>Ödeme yöntemi seçin</legend>
                      <label className={`payment-option${paymentMethod === 'BANK_TRANSFER' ? ' is-selected' : ''}`}>
                        <input type="radio" name="guestPaymentMethod" value="BANK_TRANSFER" checked={paymentMethod === 'BANK_TRANSFER'} onChange={() => { setPaymentMethod('BANK_TRANSFER'); setError(''); }} />
                        <span><strong>Havale / EFT</strong><small>%5 indirim kazan</small></span>
                      </label>
                      <div className="payment-option is-disabled" aria-disabled="true">
                        <span><strong>Kredi kartı</strong><small>Yakında eklenecektir</small></span>
                      </div>
                    </fieldset>
                    <div className="checkout-coupon">
                      <div className="checkout-coupon-heading">
                        <span className="checkout-coupon-icon" aria-hidden="true">%</span>
                        <div><strong>İndirim kodun var mı?</strong><small>Kuponunu ekle, indirimini hemen gör.</small></div>
                      </div>
                      <div className="checkout-coupon-entry">
                        <div className={`checkout-coupon-input${appliedCoupon ? ' is-applied' : ''}`}>
                          <input type="text" maxLength={40} placeholder="İndirim kodunu yaz" value={discountCode} onChange={(event) => { setDiscountCode(normalizeCouponCode(event.target.value)); setAppliedCoupon(null); setCouponMessage(null); }} />
                        </div>
                        <button type="button" className="button button-dark" disabled={couponBusy || !discountCode.trim()} onClick={handleApplyCoupon}>
                          {couponBusy ? 'Kontrol ediliyor…' : appliedCoupon ? 'Eklendi ✓' : 'Kuponu ekle'}
                        </button>
                      </div>
                      {couponMessage && <p className={`checkout-coupon-message is-${couponMessage.type}`} role="status">{couponMessage.text}</p>}
                    </div>
                    <div className="cart-summary guest-checkout-summary">
                      <div>
                        <span>Ara toplam</span>
                        <strong className="cart-total">{formatCurrency(originalTotalAmount)}</strong>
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
                      {items.filter((item) => Number(item.originalPrice) > Number(item.price)).map((item) => (
                        <div className="cart-discount-row cart-product-discount" key={`guest-product-${item.productId}-${item.size}`}>
                          <span>{item.name} · Ürün indirimi</span>
                          <strong>−{formatCurrency((Number(item.originalPrice) - Number(item.price)) * item.quantity)}</strong>
                        </div>
                      ))}
                      <div className="cart-payable-row">
                        <span>Ödenecek tutar</span>
                        <strong>{formatCurrency(totalAmount - bankTransferDiscount - couponDiscount)}</strong>
                      </div>
                    </div>
                    <button className="button button-dark guest-place-order" type="submit" disabled={submitting}>
                      <span>{submitting ? 'Sipariş oluşturuluyor...' : 'Siparişi tamamla'}</span>
                      {!submitting && <span className="guest-place-order-arrow" aria-hidden="true">→</span>}
                    </button>
                    {!paymentMethod && (
                      <p className="payment-selection-hint" role="alert">Lütfen ödeme yöntemi seçin</p>
                    )}
                    <div className="guest-register-cue">
                      <p>Bu siparişi daha sonra hesabınızdan takip etmek ister misiniz?</p>
                      <Link to="/register" className="button button-outline" onClick={closeCart}>Kayıt ol ve hesabı oluştur</Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && (
              <p className="checkout-status feedback-msg error" aria-live="polite">
                {error}
              </p>
            )}
            </form>
          )}
        </div>
      </aside>
    </>
  );
}
