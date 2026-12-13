import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getPurchases } from '../api/customer';
import { deleteCurrentUser, updateCurrentUser, updateMarketingPreference } from '../api/users';
import { getProduct } from '../api/products';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import PhoneInput, { isValidPhoneNumber } from '../components/PhoneInput';
import SearchableSelect from '../components/SearchableSelect';
import { getMyMessages } from '../api/siteContent';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import {
  BANK_TRANSFER_DETAILS,
  formatCurrency,
  formatDate,
  getPaymentMethodLabel,
  getStatusLabel,
} from '../utils/format';
import {
  getDistricts,
  normalizeCity,
  normalizeDistrict,
  TURKISH_CITIES,
} from '../utils/contact';

export default function AccountPage() {
  const { user, setUser, logout, isAdmin } = useAuth();
  const { favorites, loading: favLoading } = useFavorites();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab = searchParams.get('tab') || 'profile';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    postalCode: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: '', text: '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [passwordEditing, setPasswordEditing] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [marketingSaving, setMarketingSaving] = useState(false);
  const [marketingFeedback, setMarketingFeedback] = useState('');

  const [purchases, setPurchases] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const ordersLoaded = useRef(false);

  const [activeProduct, setActiveProduct] = useState(null);
  const [reviewError, setReviewError] = useState('');
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['profile', 'favorites', 'orders', 'messages'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    if (activeTab !== 'messages') return;
    let cancelled = false;
    setMessagesLoading(true);
    setMessagesError('');
    getMyMessages()
      .then((data) => {
        if (!cancelled) setMessages(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!cancelled) setMessagesError(err.message);
      })
      .finally(() => {
        if (!cancelled) setMessagesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  useEffect(() => {
    const messageId = searchParams.get('messageId');
    if (activeTab !== 'messages' || !messageId || messagesLoading) return;
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`account-message-${messageId}`);
      if (!target) return;
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      target.classList.remove('notification-target-enter');
      void target.offsetWidth;
      target.classList.add('notification-target-enter');
    });
  }, [activeTab, messages, messagesLoading, searchParams]);

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || '',
      address: user.address || '',
      city: user.city || '',
      district: user.district || '',
      postalCode: user.postalCode || '',
    });
  }, [user]);

  useEffect(() => {
    if (Object.keys(profileErrors).length === 0) return;
    document.querySelector('.account-profile-form [aria-invalid="true"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [profileErrors]);

  useEffect(() => {
    if (activeTab !== 'orders') return;
    let cancelled = false;
    if (!ordersLoaded.current) setOrdersLoading(true);
    setOrdersError('');
    getPurchases()
      .then((data) => {
        if (!cancelled) {
          setPurchases(Array.isArray(data) ? data : []);
          ordersLoaded.current = true;
        }
      })
      .catch((err) => {
        if (!cancelled) setOrdersError(err.message);
      })
      .finally(() => {
        if (!cancelled) setOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  useEffect(() => {
    const orderId = searchParams.get('orderId');
    if (activeTab !== 'orders' || !orderId || ordersLoading) return;
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`account-order-${orderId}`);
      if (!target) return;
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      target.classList.remove('notification-target-enter');
      void target.offsetWidth;
      target.classList.add('notification-target-enter');
    });
  }, [activeTab, ordersLoading, purchases, searchParams]);

  function switchTab(tab) {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  }

  function updateProfileField(field, value) {
    setProfileForm((current) => ({ ...current, [field]: value }));
    setProfileErrors((current) => {
      const next = { ...current };
      delete next[field];
      if (field === 'city') delete next.district;
      return next;
    });
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    if (!user) return;
    const phone = profileForm.phone;
    const phoneChanged = phone !== (user.phone || '');
    const errors = {};
    if (!profileForm.firstName.trim()) errors.firstName = 'Ad alanı zorunludur.';
    if (!profileForm.lastName.trim()) errors.lastName = 'Soyad alanı zorunludur.';
    if (phoneChanged && !isValidPhoneNumber(phone)) {
      errors.phone = 'Geçerli ülke kodu ve telefon numaranızı girin.';
    }
    const city = normalizeCity(profileForm.city);
    if (!profileForm.address.trim()) {
      errors.address = 'Teslimat için açık adres bilgisi zorunludur.';
    }
    if (!city) {
      errors.city = 'Listeden bir şehir seçin.';
    }
    if (!normalizeDistrict(city, profileForm.district)) {
      errors.district = 'Seçtiğiniz şehre ait bir ilçe seçin.';
    }
    if (!/^\d{5}$/.test(profileForm.postalCode.trim())) {
      errors.postalCode = 'Posta kodu 5 rakamdan oluşmalıdır.';
    }
    if (passwordEditing && newPassword && (
      newPassword.length < 8
        || newPassword.length > 32
    )) {
      errors.password = newPassword.length < 8
        ? 'En az 8 karakter olmalıdır.'
        : 'En fazla 32 karakter olmalıdır.';
    }
    setProfileErrors(errors);
    if (Object.keys(errors).length > 0) {
      setProfileFeedback({ type: '', text: '' });
      return;
    }
    setProfileSaving(true);
    setProfileErrors({});
    setProfileFeedback({ type: '', text: '' });

    try {
      const payload = {
        firstName:
          profileForm.firstName.trim() === (user.firstName || '').trim()
            ? null
            : profileForm.firstName.trim(),
        lastName:
          profileForm.lastName.trim() === (user.lastName || '').trim()
            ? null
            : profileForm.lastName.trim(),
        phone: phoneChanged ? phone : null,
        address:
          profileForm.address.trim() === (user.address || '').trim()
            ? null
            : profileForm.address.trim(),
        city: city && city !== (user.city || '').trim() ? city : null,
        district:
          profileForm.district.trim() === (user.district || '').trim()
            ? null
            : profileForm.district.trim(),
        postalCode:
          profileForm.postalCode.trim() === (user.postalCode || '').trim()
            ? null
            : profileForm.postalCode.trim(),
        newPassword: passwordEditing && newPassword ? newPassword : null,
      };
      const updated = await updateCurrentUser(payload);
      setUser(updated);
      setPasswordEditing(false);
      setNewPassword('');

      setProfileFeedback({
        type: '',
        text: '',
      });
      window.dispatchEvent(new CustomEvent('bsco-live-notification', {
        detail: {
          title: 'Profiliniz güncellendi',
          message: 'Bilgileriniz güvenle kaydedildi.',
          duration: 1500,
          variant: 'notification-toast-profile',
        },
      }));
      navigate('/', { replace: true });
    } catch (err) {
      setProfileFeedback({ type: 'error', text: err.message });
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (!user || deleting) return;
    setDeleting(true);
    try {
      await deleteCurrentUser();
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      setProfileFeedback({ type: 'error', text: err.message });
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  async function handleMarketingPreferenceChange(allowed) {
    setMarketingSaving(true);
    setMarketingFeedback('');
    try {
      const updated = await updateMarketingPreference(allowed);
      setUser(updated);
      setMarketingFeedback(allowed
        ? 'Kampanya e-postaları tercihiniz kaydedildi.'
        : 'Kampanya e-postaları kapatıldı.');
    } catch (err) {
      setMarketingFeedback(err.message || 'Tercihiniz kaydedilemedi.');
    } finally {
      setMarketingSaving(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/');
  }

  async function openReview(productId) {
    setReviewError('');
    try {
      setActiveProduct(await getProduct(productId));
    } catch (err) {
      setReviewError(err.message);
    }
  }

  return (
    <main className="page-shell section-pad">
      <div className="dashboard-header">
        <div>
          <p className="eyebrow">BSCO / Hesabım</p>
          <h1>
            Merhaba,
            <br />
            <em>{user?.firstName || 'Üye'}.</em>
          </h1>
        </div>
        <div className="dashboard-header-actions">
          {isAdmin && (
            <Link to="/admin" className="button button-dark">
              Admin Paneli
            </Link>
          )}
          <button
            type="button"
            className="button button-outline"
            onClick={handleLogout}
          >
            Çıkış Yap
          </button>
        </div>
      </div>

      <div className="dashboard-tabs" role="tablist" aria-label="Hesap sekmeleri">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          className={`filter-button${activeTab === 'profile' ? ' active' : ''}`}
          onClick={() => switchTab('profile')}
        >
          Profil Bilgileri
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'favorites'}
          className={`filter-button${activeTab === 'favorites' ? ' active' : ''}`}
          onClick={() => switchTab('favorites')}
        >
          Favorilerim <span>{favorites.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'orders'}
          className={`filter-button${activeTab === 'orders' ? ' active' : ''}`}
          onClick={() => switchTab('orders')}
        >
          Siparişlerim
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'messages'}
          className={`filter-button${activeTab === 'messages' ? ' active' : ''}`}
          onClick={() => switchTab('messages')}
        >
          Mesajlarım
        </button>
      </div>

      {activeTab === 'profile' && (
        <section className="dashboard-section">
          <div className="account-profile-grid">
            <form className="editorial-form account-profile-form" onSubmit={handleProfileSubmit} noValidate>
              <div className="profile-form-section">
                <p className="eyebrow">Kişisel Bilgiler</p>
              <div className="form-row-2">
                <label>
                  Ad
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={profileForm.firstName}
                    aria-invalid={Boolean(profileErrors.firstName)}
                    onChange={(e) => updateProfileField('firstName', e.target.value)}
                  />
                  {profileErrors.firstName && <small className="field-error" role="alert">{profileErrors.firstName}</small>}
                </label>
                <label>
                  Soyad
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={profileForm.lastName}
                    aria-invalid={Boolean(profileErrors.lastName)}
                    onChange={(e) => updateProfileField('lastName', e.target.value)}
                  />
                  {profileErrors.lastName && <small className="field-error" role="alert">{profileErrors.lastName}</small>}
                </label>
              </div>

              <div className="form-row-2">
                <label>
                  Telefon
                  <PhoneInput
                    value={profileForm.phone}
                    invalid={Boolean(profileErrors.phone)}
                    onChange={(phone) => updateProfileField('phone', phone)}
                  />
                  {profileErrors.phone && <small className="field-error" role="alert">{profileErrors.phone}</small>}
                </label>
                <label>
                  E-posta
                  <input
                    type="email"
                    required
                    maxLength={150}
                    value={user?.email || ''}
                    disabled
                  />
                </label>
              </div>

              <label>
                Şifre
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Yeni şifreniz"
                  minLength={8}
                  maxLength={32}
                  value={newPassword}
                  aria-invalid={Boolean(profileErrors.password)}
                  readOnly={!passwordEditing}
                  onFocus={() => {
                    if (!passwordEditing) {
                      setPasswordEditing(true);
                      setNewPassword('');
                    }
                  }}
                  onClick={() => {
                    if (!passwordEditing) {
                      setPasswordEditing(true);
                      setNewPassword('');
                    }
                  }}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setProfileErrors((current) => {
                      const next = { ...current };
                      delete next.password;
                      return next;
                    });
                  }}
                />
                {profileErrors.password && <small className="field-error" role="alert">{profileErrors.password}</small>}
              </label>

              </div>

              <div className="profile-form-section profile-address-section">
              <p className="eyebrow">Adres Bilgileri</p>
              <label>
                Açık Adres
                <textarea
                  required
                  maxLength={500}
                  rows="3"
                  value={profileForm.address}
                  aria-invalid={Boolean(profileErrors.address)}
                  onChange={(e) => updateProfileField('address', e.target.value)}
                />
                {profileErrors.address && <small className="field-error" role="alert">{profileErrors.address}</small>}
              </label>

              <div className="form-row-2">
                <div className="form-field">
                  <SearchableSelect
                    label="Şehir"
                    value={profileForm.city}
                    options={TURKISH_CITIES}
                    placeholder="Şehir seçin..."
                    error={profileErrors.city}
                    onChange={(city) => {
                      updateProfileField('city', city);
                      setProfileForm((current) => ({ ...current, district: '' }));
                    }}
                  />
                </div>
                <div className="form-field">
                  <SearchableSelect
                    label="İlçe"
                    value={profileForm.district}
                    options={getDistricts(profileForm.city)}
                    placeholder={profileForm.city ? 'İlçe seçin...' : 'Önce şehir seçin'}
                    error={profileErrors.district}
                    disabled={!normalizeCity(profileForm.city)}
                    onChange={(district) => updateProfileField('district', district)}
                  />
                </div>
              </div>
              <label>
                Posta Kodu
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{5}"
                  maxLength={5}
                  autoComplete="postal-code"
                  placeholder="Posta kodunuz"
                  value={profileForm.postalCode}
                  aria-invalid={Boolean(profileErrors.postalCode)}
                  onChange={(e) => updateProfileField('postalCode', e.target.value.replace(/\D/g, '').slice(0, 5))}
                />
                {profileErrors.postalCode && <small className="field-error" role="alert">{profileErrors.postalCode}</small>}
              </label>
              </div>

              {profileFeedback.text && (
                <p className={`feedback-msg ${profileFeedback.type}`}>
                  {profileFeedback.text}
                </p>
              )}

              <button
                type="submit"
                className="button button-dark"
                disabled={profileSaving}
              >
                {profileSaving ? 'Kaydediliyor...' : 'Bilgileri güncelle'}
              </button>
            </form>

            <aside className="account-side-card">
              <p className="eyebrow">Üyelik Özeti</p>
              <h3>
                {user?.firstName} {user?.lastName}
              </h3>
              <p className="muted-copy">{user?.email}</p>
              <div className="role-badges">
                {(user?.roles || []).map((role) => (
                  <span key={role} className="role-badge">
                    {role}
                  </span>
                ))}
              </div>

              {!isAdmin && (
                <div className="marketing-preference">
                  <p className="eyebrow">E-posta Tercihleri</p>
                  <label>
                    <input
                      type="checkbox"
                      checked={Boolean(user?.marketingEmailsAllowed)}
                      disabled={marketingSaving}
                      onChange={(event) => handleMarketingPreferenceChange(event.target.checked)}
                    />
                    <span>Koleksiyon ve kampanya e-postalarını almak istiyorum.</span>
                  </label>
                  {marketingFeedback && <p className="muted-copy" role="status">{marketingFeedback}</p>}
                </div>
              )}

              {!isAdmin && (
                <div className="danger-zone">
                  <p className="eyebrow">Hesap İşlemleri</p>
                  <p className="muted-copy">
                    Hesabınızı sildiğinizde favorileriniz, yorumlarınız ve sipariş geçmişiniz kalıcı olarak silinir.
                  </p>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      className="button button-danger-outline"
                      onClick={() => setConfirmDelete(true)}
                    >
                      Hesabımı Sil
                    </button>
                  ) : (
                    <div className="confirm-row">
                      <button
                        type="button"
                        className="button button-danger"
                        disabled={deleting}
                        onClick={handleDeleteAccount}
                      >
                        {deleting ? 'Siliniyor...' : 'Evet, kalıcı olarak sil'}
                      </button>
                      <button
                        type="button"
                        className="button button-outline"
                        onClick={() => setConfirmDelete(false)}
                      >
                        Vazgeç
                      </button>
                    </div>
                  )}
                </div>
              )}
            </aside>
          </div>
        </section>
      )}

      {activeTab === 'messages' && (
        <section className="dashboard-section">
          <div className="support-thread-grid">
            <div>
              <p className="eyebrow">Destek Taleplerim ({messages.length})</p>
              {messagesLoading ? (
                <div className="state-box"><p className="muted-copy">Mesajlarınız yükleniyor...</p></div>
              ) : messagesError ? (
                <div className="state-box state-box-error"><p>{messagesError}</p></div>
              ) : messages.length === 0 ? (
                <div className="state-box"><p className="muted-copy">Henüz gönderilmiş bir mesajınız yok.</p></div>
              ) : (
                <div className="support-thread-list">
                  {messages.map((message) => (
                    <article
                      key={message.id}
                      id={`account-message-${message.id}`}
                      className="support-thread"
                    >
                      <div className="support-thread-meta">
                        <span className="support-thread-label">Sorunuz</span>
                        <small>{formatDate(message.createdAt)}</small>
                      </div>
                      <p className="support-question">{message.message}</p>
                      {message.reply ? (
                        <div className="support-answer">
                          <span className="support-thread-label">Yanıtımız</span>
                          <p>{message.reply}</p>
                        </div>
                      ) : (
                        <p className="support-awaiting">Yanıt bekleniyor</p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
            <aside className="support-thread-info">
              <p className="eyebrow">Yardım</p>
              <h3>Mesajınıza yanıt geldiğinde bildirim alırsınız.</h3>
              <p className="muted-copy">Yeni bir destek mesajı göndermek için iletişim formunu kullanabilirsiniz.</p>
            </aside>
          </div>
        </section>
      )}

      {activeTab === 'favorites' && (
        <section className="dashboard-section account-favorites-section">
          {favLoading ? (
            <div className="state-box">
              <p className="muted-copy">Favorileriniz yükleniyor...</p>
            </div>
          ) : favorites.length === 0 ? (
            <div className="state-box">
              <p className="eyebrow">Henüz favori yok</p>
              <p className="muted-copy">
                Beğendiğiniz tasarımları kalp ikonuna tıklayarak buraya kaydedebilirsiniz.
              </p>
            </div>
          ) : (
            <div className="product-grid">
              {favorites.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  onOpenDetail={setActiveProduct}
                  suppressFavoriteToast
                />
              ))}
            </div>
          )}
          <Link to="/collection" className="button button-outline favorites-collection-link">
            Koleksiyona göz at
          </Link>
        </section>
      )}

      {activeTab === 'orders' && (
        <section className="dashboard-section">
          {reviewError && (
            <div className="state-box state-box-error">
              <p>{reviewError}</p>
            </div>
          )}
          {ordersLoading ? (
            <div className="state-box">
              <p className="muted-copy">Siparişleriniz yükleniyor...</p>
            </div>
          ) : ordersError ? (
            <div className="state-box state-box-error">
              <p>{ordersError}</p>
            </div>
          ) : purchases.length === 0 ? (
            <div className="state-box">
              <p className="eyebrow">Henüz siparişiniz yok</p>
              <p className="muted-copy">
                Koleksiyonumuzdan seçim yaparak ilk siparişinizi oluşturabilirsiniz.
              </p>
              <Link to="/collection" className="button button-dark" style={{ marginTop: 18 }}>
                Alışverişe başla
              </Link>
            </div>
          ) : (
            <div className="orders-list">
              {purchases.map((order) => (
                <article
                  key={order.id}
                  id={`account-order-${order.id}`}
                  className="order-card"
                >
                  <div className="order-card-head">
                    <div>
                      <p className="eyebrow">Sipariş #{String(order.id).slice(0, 8)}</p>
                      <small className="muted-copy">{formatDate(order.createdAt)}</small>
                      <p className="muted-copy">
                        Ödeme: {getPaymentMethodLabel(order.paymentMethod)}
                        {Number(order.bankTransferDiscountAmount ?? (order.couponCode ? 0 : order.discountAmount)) > 0
                          ? ` · Havale indirimi: ${formatCurrency(order.bankTransferDiscountAmount ?? order.discountAmount)}`
                          : ''}
                        {Number(order.couponDiscountAmount) > 0
                          ? ` · Kupon${order.couponCode ? ` (${order.couponCode})` : ''}: ${formatCurrency(order.couponDiscountAmount)}`
                          : ''}
                      </p>
                    </div>
                    <div className="order-card-right">
                      <span className={`status-badge status-${String(order.status || '').toLowerCase()}`}>
                        {getStatusLabel(order.status)}
                      </span>
                      <strong className="order-total">
                        {formatCurrency(order.total)}
                      </strong>
                    </div>
                  </div>

                  <div className="order-items">
                    {order.trackingCode && (
                      <p className="muted-copy">
                        Kargo kodu: <strong>{order.trackingCode}</strong>
                      </p>
                    )}
                    {order.status === 'WAITING_PAYMENT' && order.paymentMethod === 'BANK_TRANSFER' && (
                      <div className="transfer-payment-details">
                        <p className="eyebrow">Havale / EFT hesap bilgileri</p>
                        <p>
                          Hesap sahibi:{' '}
                          <strong>{BANK_TRANSFER_DETAILS.accountHolder}</strong>
                        </p>
                        <p>
                          IBAN:{' '}
                          <strong className="transfer-iban">{BANK_TRANSFER_DETAILS.iban}</strong>
                        </p>
                        <p>
                          Açıklama:{' '}
                          <strong>{String(order.id).slice(0, 8)}</strong>
                        </p>
                        <p className="transfer-payment-notice">
                          Havale/EFT yaparken açıklama alanına yukarıdaki kısa kodu yazın. Ödeme sipariş
                          tarihinden itibaren 1 saat içinde tamamlanmazsa siparişiniz iptal edilir.
                        </p>
                      </div>
                    )}
                    {(order.items || []).map((item, idx) => (
                      <div key={idx} className="order-item-row">
                        <div>
                          <strong>{item.product?.name || 'BSCO Tasarım'}</strong>
                          <span>
                            Beden {item.size} · {item.quantity} adet · Birim{' '}
                            {formatCurrency(item.unitPrice)}
                          </span>
                        </div>
                        {item.productId && order.status === 'COMPLETED' && (
                          <button
                            type="button"
                            className="text-link-btn"
                            onClick={() => openReview(item.productId)}
                          >
                            Değerlendir
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeProduct && (
        <ProductModal
          product={activeProduct}
          onClose={() => setActiveProduct(null)}
        />
      )}
    </main>
  );
}
