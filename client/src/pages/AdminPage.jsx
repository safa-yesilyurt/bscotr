import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  activateProduct,
  getAdminProducts,
  getAdminDashboard,
  updateAdminUser,
} from '../api/admin';
import {
  createProduct,
  deactivateProduct,
  updateProduct,
} from '../api/products';
import { uploadMedia } from '../api/siteContent';
import { deleteUser, getAllUsers } from '../api/users';
import AdminModerationTab from '../components/admin/AdminModerationTab';
import AdminOrdersTab from '../components/admin/AdminOrdersTab';
import SiteContentEditorTab from '../components/admin/SiteContentEditorTab';
import PhoneInput, { isValidPhoneNumber } from '../components/PhoneInput';
import SearchableSelect from '../components/SearchableSelect';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  FALLBACK_IMAGE,
  SIZES,
  formatCurrency,
  getTotalStock,
} from '../utils/format';
import {
  getDistricts,
  normalizeCity,
  normalizeDistrict,
  TURKISH_CITIES,
} from '../utils/contact';

const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024;

const EMPTY_PRODUCT_FORM = {
  name: '',
  price: '',
  description: '',
  imagePath: '',
  imageUrl: '',
  stock: { '34': 0, '36': 2, '38': 2, '40': 1, '42': 0 },
};

export default function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    ['content', 'products', 'orders', 'users', 'moderation'].includes(tabParam)
      ? tabParam
      : 'content'
  );
  const focusSection = searchParams.get('section');
  const { user: currentUser } = useAuth();
  const { notifyProductsChanged } = useCart();

  useEffect(() => {
    if (['content', 'products', 'orders', 'users', 'moderation'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  function switchAdminTab(tab) {
    if (tab === activeTab) return;
    setActiveTab(tab);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', tab);
    if (tab !== 'orders') nextParams.delete('orderId');
    if (tab !== 'moderation') {
      nextParams.delete('messageId');
      nextParams.delete('reviewId');
      nextParams.delete('section');
    }
    setSearchParams(nextParams, { replace: true });
  }

  const [dashboard, setDashboard] = useState(null);
  const [dashboardError, setDashboardError] = useState('');
  // Products state
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [productSaving, setProductSaving] = useState(false);
  const [productUploading, setProductUploading] = useState(false);
  const [productFeedback, setProductFeedback] = useState({ type: '', text: '' });

  // Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const usersLoaded = useRef(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    postalCode: '',
  });
  const [userSaving, setUserSaving] = useState(false);
  const [userFeedback, setUserFeedback] = useState({ type: '', text: '' });

  const loadDashboard = useCallback(async () => {
    try {
      setDashboard(await getAdminDashboard());
      setDashboardError('');
    } catch (err) {
      setDashboardError(err.message);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError('');
    try {
      const data = await getAdminProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setProductsError(err.message);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    if (!usersLoaded.current) setUsersLoading(true);
    setUsersError('');
    try {
      const data = await getAllUsers();
      setUsers(Array.isArray(data) ? data : []);
      usersLoaded.current = true;
    } catch (err) {
      setUsersError(err.message);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    loadProducts();
  }, [loadDashboard, loadProducts]);

  useEffect(() => {
    if (activeTab === 'users') {
      loadUsers();
    }
  }, [activeTab, loadUsers]);

  function startEditProduct(product) {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name || '',
      price: String(product.price ?? ''),
      description: product.description || '',
      imagePath: product.images?.[0]?.startsWith('/media/') ? product.images[0] : '',
      imageUrl: product.imageUrl || '',
      stock: SIZES.reduce(
        (acc, size) => ({ ...acc, [size]: Number(product.stock?.[size] ?? 0) }),
        {}
      ),
    });
    setProductFeedback({ type: '', text: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetProductForm() {
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT_FORM);
    setProductFeedback({ type: '', text: '' });
  }

  async function handleProductImageUpload(file) {
    if (!file) return;
    if (file.size > MAX_PRODUCT_IMAGE_SIZE) {
      setProductFeedback({ type: 'error', text: 'Görsel dosyası 5 MB veya daha küçük olmalıdır.' });
      return;
    }
    setProductUploading(true);
    setProductFeedback({ type: '', text: '' });
    try {
      const res = await uploadMedia(file);
      if (res?.path) {
        setProductForm((p) => ({ ...p, imagePath: res.path, imageUrl: res.url }));
        setProductFeedback({ type: 'success', text: 'Ürün görseli yüklendi.' });
      }
    } catch (err) {
      setProductFeedback({ type: 'error', text: err.message });
    } finally {
      setProductUploading(false);
    }
  }

  async function handleProductSubmit(e) {
    e.preventDefault();
    if (!productForm.imagePath) {
      setProductFeedback({ type: 'error', text: 'Ürün kaydetmeden önce görsel dosyası yükleyin.' });
      return;
    }
    setProductSaving(true);
    setProductFeedback({ type: '', text: '' });

    const payload = {
      name: productForm.name.trim(),
      price: Number(productForm.price),
      description: productForm.description.trim(),
      images: productForm.imagePath ? [productForm.imagePath] : [],
      stock: SIZES.reduce(
        (acc, size) => ({
          ...acc,
          [size]: Math.max(0, parseInt(productForm.stock[size], 10) || 0),
        }),
        {}
      ),
    };

    try {
      if (editingProductId) {
        await updateProduct(editingProductId, payload);
        setProductFeedback({ type: 'success', text: 'Ürün başarıyla güncellendi.' });
      } else {
        await createProduct(payload);
        setProductFeedback({ type: 'success', text: 'Yeni ürün koleksiyona eklendi.' });
      }
      resetProductForm();
      await Promise.all([loadProducts(), loadDashboard()]);
      notifyProductsChanged();
    } catch (err) {
      setProductFeedback({ type: 'error', text: err.message });
    } finally {
      setProductSaving(false);
    }
  }

  async function handleDeactivateProduct(product) {
    if (!window.confirm(`"${product.name}" ürününü yayından kaldırmak istediğinize emin misiniz?`)) {
      return;
    }
    try {
      await deactivateProduct(product.id);
      if (editingProductId === product.id) resetProductForm();
      await Promise.all([loadProducts(), loadDashboard()]);
      notifyProductsChanged();
    } catch (err) {
      setProductsError(err.message);
    }
  }

  function startEditUser(u) {
    setEditingUser(u);
    setUserForm({
      firstName: u.firstName || '',
      lastName: u.lastName || '',
      phone: u.phone || '',
      address: u.address || '',
      city: u.city || '',
      district: u.district || '',
      postalCode: u.postalCode || '',
    });
    setUserFeedback({ type: '', text: '' });
  }

  async function handleUserSubmit(e) {
    e.preventDefault();
    if (!editingUser) return;
    const phone = userForm.phone;
    const phoneChanged = phone !== (editingUser.phone || '');
    if (phoneChanged && !isValidPhoneNumber(phone)) {
      setUserFeedback({ type: 'error', text: 'Geçerli ülke kodu ve telefon numaranızı girin.' });
      return;
    }
    const city = normalizeCity(userForm.city);
    if (userForm.city.trim() !== (editingUser.city || '').trim() && userForm.city.trim() && !city) {
      setUserFeedback({ type: 'error', text: 'Listeden bir şehir seçin.' });
      return;
    }
    if ((city !== (editingUser.city || '').trim()
      || userForm.district.trim() !== (editingUser.district || '').trim())
      && !normalizeDistrict(city || editingUser.city, userForm.district)) {
      setUserFeedback({ type: 'error', text: 'Seçtiğiniz şehre ait bir ilçe seçin.' });
      return;
    }
    if (userForm.postalCode.trim() !== (editingUser.postalCode || '').trim()
      && userForm.postalCode.trim()
      && !/^\d{5}$/.test(userForm.postalCode.trim())) {
      setUserFeedback({ type: 'error', text: 'Posta kodu 5 rakamdan oluşmalıdır.' });
      return;
    }
    setUserSaving(true);
    setUserFeedback({ type: '', text: '' });
    try {
      await updateAdminUser(editingUser.id, {
        firstName: userForm.firstName.trim() === (editingUser.firstName || '').trim() ? null : userForm.firstName.trim(),
        lastName: userForm.lastName.trim() === (editingUser.lastName || '').trim() ? null : userForm.lastName.trim(),
        phone: phoneChanged ? phone : null,
        address: userForm.address.trim() === (editingUser.address || '').trim() ? null : userForm.address.trim(),
        city: city && city !== (editingUser.city || '').trim() ? city : null,
        district: userForm.district.trim() === (editingUser.district || '').trim()
          ? null
          : userForm.district.trim() || null,
        postalCode: userForm.postalCode.trim() === (editingUser.postalCode || '').trim()
          ? null
          : userForm.postalCode.trim() || null,
      });
      setUserFeedback({ type: 'success', text: 'Kullanıcı bilgileri güncellendi.' });
      setEditingUser(null);
      await Promise.all([loadUsers(), loadDashboard()]);
    } catch (err) {
      setUserFeedback({ type: 'error', text: err.message });
    } finally {
      setUserSaving(false);
    }
  }

  async function handleActivateProduct(product) {
    try {
      await activateProduct(product.id);
      await Promise.all([loadProducts(), loadDashboard()]);
      notifyProductsChanged();
    } catch (err) {
      setProductsError(err.message);
    }
  }

  async function handleDeleteUser(u) {
    if (u.id === currentUser?.id) {
      setUsersError('Kendi yönetici hesabınızı buradan silemezsiniz.');
      return;
    }
    if (!window.confirm(`${u.firstName} ${u.lastName} (${u.email}) kullanıcısını silmek istediğinize emin misiniz?`)) {
      return;
    }
    try {
      await deleteUser(u.id);
      if (editingUser?.id === u.id) setEditingUser(null);
      await Promise.all([loadUsers(), loadDashboard()]);
    } catch (err) {
      setUsersError(err.message);
    }
  }

  return (
    <main className="page-shell section-pad">
      <div className="dashboard-header">
        <div>
          <p className="eyebrow">BSCO / Yönetim</p>
          <h1>
            Admin
            <br />
            <em>Paneli</em>
          </h1>
        </div>
        <div className="admin-stats">
          <div>
            <strong>
              {dashboard ? `${dashboard.activeProducts}/${dashboard.totalProducts}` : products.length}
            </strong>
            <span>Aktif Ürün</span>
          </div>
          <div>
            <strong>{dashboard ? dashboard.totalUsers : users.length || '—'}</strong>
            <span>Üye</span>
          </div>
          <div>
            <strong>{dashboard?.totalOrders ?? '—'}</strong>
            <span>Sipariş</span>
          </div>
          <div>
            <strong>{dashboard ? formatCurrency(dashboard.totalRevenue) : '—'}</strong>
            <span>Toplam Ciro</span>
          </div>
          <div>
            <strong>{dashboard?.unreadMessages ?? '—'}</strong>
            <span>Yeni Mesaj</span>
          </div>
        </div>
      </div>
      {dashboardError && (
        <div className="state-box state-box-error" role="alert">
          <p>{dashboardError}</p>
        </div>
      )}

      <div className="dashboard-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'content'}
          className={`filter-button${activeTab === 'content' ? ' active' : ''}`}
          onClick={() => switchAdminTab('content')}
        >
          Site İçeriği
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'products'}
          className={`filter-button${activeTab === 'products' ? ' active' : ''}`}
          onClick={() => switchAdminTab('products')}
        >
          Ürünler <span>{products.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'orders'}
          className={`filter-button${activeTab === 'orders' ? ' active' : ''}`}
          onClick={() => switchAdminTab('orders')}
        >
          Siparişler {dashboard ? <span>{dashboard.totalOrders}</span> : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'users'}
          className={`filter-button${activeTab === 'users' ? ' active' : ''}`}
          onClick={() => switchAdminTab('users')}
        >
          Kullanıcılar {dashboard ? <span>{dashboard.totalUsers}</span> : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'moderation'}
          className={`filter-button${activeTab === 'moderation' ? ' active' : ''}`}
          onClick={() => switchAdminTab('moderation')}
        >
          Yorumlar &amp; Mesajlar{' '}
          {dashboard?.unreadMessages > 0 ? <span>{dashboard.unreadMessages}</span> : null}
        </button>
      </div>

      <div key={activeTab} className="admin-tab-content">
        {activeTab === 'content' && <SiteContentEditorTab />}

        {activeTab === 'products' && (
          <section className="dashboard-section admin-products-layout">
          <form className="editorial-form admin-form-card" onSubmit={handleProductSubmit}>
            <div className="admin-form-head">
              <p className="eyebrow">
                {editingProductId ? `Ürünü Düzenle #${editingProductId}` : 'Yeni Ürün Ekle'}
              </p>
              {editingProductId && (
                <button type="button" className="text-link-btn" onClick={resetProductForm}>
                  Vazgeç
                </button>
              )}
            </div>

            <label>
              Ürün Adı
              <input
                type="text"
                required
                maxLength={160}
                placeholder="Ürün adını girin"
                value={productForm.name}
                onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
              />
            </label>

            <label>
              Fiyat (₺)
              <input
                type="number"
                required
                min="0"
                step="0.01"
                placeholder="Fiyat girin"
                value={productForm.price}
                onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
              />
            </label>

            <label>
              Açıklama / Kumaş &amp; Koleksiyon Detayı
              <textarea
                rows="3"
                maxLength={2000}
                required
                placeholder="Ürün kumaş ve koleksiyon detayları"
                value={productForm.description}
                onChange={(e) =>
                  setProductForm((p) => ({ ...p, description: e.target.value }))
                }
              />
            </label>

            <div className="cms-media-box">
              <div className="cms-media-thumb">
                <img
                  src={productForm.imageUrl || FALLBACK_IMAGE}
                  alt="Ürün görseli önizlemesi"
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_IMAGE;
                  }}
                />
              </div>
              <div className="cms-media-controls">
                <span className="cms-field">
                  <span>Ürün görseli</span>
                  <span className="muted-copy">
                    {productForm.imagePath ? 'Yüklenmiş görsel' : 'Henüz görsel yüklenmedi'}
                  </span>
                </span>
                <div className="cms-media-actions">
                  <label className="cms-upload-btn">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                    </svg>
                    {productUploading ? 'Yükleniyor...' : 'Görsel Seç'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      hidden
                      onChange={(e) => {
                        handleProductImageUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <span className="muted-copy">JPG, PNG, WEBP veya GIF · En fazla 5 MB</span>
                </div>
              </div>
            </div>

            <div className="admin-stock-group">
              <span>Beden Bazlı Stok Adetleri</span>
              <div className="admin-stock-grid">
                {SIZES.map((size) => (
                  <label key={size} className="stock-input-box">
                    <span>{size}</span>
                    <input
                      type="number"
                      min="0"
                      value={productForm.stock[size]}
                      onChange={(e) =>
                        setProductForm((p) => ({
                          ...p,
                          stock: { ...p.stock, [size]: e.target.value },
                        }))
                      }
                    />
                  </label>
                ))}
              </div>
            </div>

            {productFeedback.text && (
              <p className={`feedback-msg ${productFeedback.type}`}>
                {productFeedback.text}
              </p>
            )}

            <button
              type="submit"
              className="button button-dark"
              disabled={productSaving}
            >
              {productSaving
                ? 'Kaydediliyor...'
                : editingProductId
                ? 'Değişiklikleri Kaydet'
                : 'Ürün Oluştur'}
            </button>
          </form>

          <div className="admin-list-col">
            <p className="eyebrow">Yayındaki Ürünler</p>
            {productsLoading ? (
              <div className="state-box">
                <p className="muted-copy">Ürünler yükleniyor...</p>
              </div>
            ) : productsError ? (
              <div className="state-box state-box-error">
                <p>{productsError}</p>
              </div>
            ) : products.length === 0 ? (
              <div className="state-box">
                <p className="muted-copy">
                  Henüz ürün yok. Soldaki formdan ilk ürünü ekleyebilirsiniz.
                </p>
              </div>
            ) : (
              <div className="admin-product-list">
                {products.map((product) => (
                  <article
                    key={product.id}
                    className={`admin-product-row${product.active === false ? ' is-inactive' : ''}`}
                  >
                    <img
                      src={product.imageUrl || FALLBACK_IMAGE}
                      alt={product.name}
                      onError={(e) => {
                        if (e.currentTarget.src !== FALLBACK_IMAGE) {
                          e.currentTarget.src = FALLBACK_IMAGE;
                        }
                      }}
                    />
                    <div className="admin-product-body">
                      <div className="admin-product-top">
                        <div>
                          <h3>{product.name}</h3>
                          <span
                            className={`status-badge${
                              product.active === false ? ' status-cancelled' : ' status-completed'
                            }`}
                          >
                            {product.active === false ? 'Pasif' : 'Aktif'}
                          </span>
                        </div>
                        <strong>{formatCurrency(product.price)}</strong>
                      </div>
                      <p className="muted-copy">{product.description || '—'}</p>
                      <div className="admin-stock-pills">
                        {SIZES.map((size) => (
                          <span
                            key={size}
                            className={`stock-pill${
                              Number(product.stock?.[size] ?? 0) === 0 ? ' empty' : ''
                            }`}
                          >
                            {size}: {product.stock?.[size] ?? 0}
                          </span>
                        ))}
                        <span className="stock-pill total">
                          Toplam: {getTotalStock(product.stock)}
                        </span>
                      </div>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="text-link-btn"
                          onClick={() => startEditProduct(product)}
                        >
                          Düzenle
                        </button>
                        {product.active === false ? (
                          <button
                            type="button"
                            className="text-link-btn"
                            onClick={() => handleActivateProduct(product)}
                          >
                            Aktifleştir
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="text-link-btn danger"
                            onClick={() => handleDeactivateProduct(product)}
                          >
                            Yayından Kaldır
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
          </section>
        )}

        {activeTab === 'users' && (
          <section className="dashboard-section">
          {userFeedback.text && (
            <p className={`feedback-banner ${userFeedback.type}`}>
              {userFeedback.text}
            </p>
          )}
          {usersError && (
            <div className="state-box state-box-error" style={{ marginBottom: 24 }}>
              <p>{usersError}</p>
            </div>
          )}

          {editingUser && (
            <form
              className="editorial-form admin-user-edit-box"
              onSubmit={handleUserSubmit}
            >
              <div className="admin-form-head">
                <p className="eyebrow">
                  Kullanıcıyı Düzenle ({editingUser.email})
                </p>
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => setEditingUser(null)}
                >
                  Kapat
                </button>
              </div>
              <div className="form-row-2">
                <label>
                  Ad
                  <input
                    type="text"
                    required
                    value={userForm.firstName}
                    onChange={(e) =>
                      setUserForm((p) => ({ ...p, firstName: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Soyad
                  <input
                    type="text"
                    required
                    value={userForm.lastName}
                    onChange={(e) =>
                      setUserForm((p) => ({ ...p, lastName: e.target.value }))
                    }
                  />
                </label>
              </div>
              <div className="form-row-2">
                <label>
                  Telefon
                  <PhoneInput
                    value={userForm.phone}
                    onChange={(phone) => setUserForm((p) => ({ ...p, phone }))}
                  />
                </label>
                <label>
                  E-posta
                  <input
                    type="email"
                    value={editingUser.email}
                    disabled
                  />
                </label>
              </div>
              <div className="form-row-2">
                <div className="form-field">
                  <SearchableSelect
                    label="Şehir"
                    value={userForm.city}
                    options={TURKISH_CITIES}
                    placeholder="Şehir seçin..."
                    onChange={(city) => setUserForm((p) => ({ ...p, city, district: '' }))}
                  />
                </div>
                <div className="form-field">
                  <SearchableSelect
                    label="İlçe"
                    value={userForm.district}
                    options={getDistricts(userForm.city)}
                    placeholder={userForm.city ? 'İlçe seçin...' : 'Önce şehir seçin'}
                    disabled={!normalizeCity(userForm.city)}
                    onChange={(district) => setUserForm((p) => ({ ...p, district }))}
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
                  placeholder="Posta kodu"
                  value={userForm.postalCode}
                  onChange={(e) => setUserForm((p) => ({
                    ...p,
                    postalCode: e.target.value.replace(/\D/g, '').slice(0, 5),
                  }))}
                />
              </label>
              <label>
                Adres
                <input
                  type="text"
                  required
                  value={userForm.address}
                  onChange={(e) =>
                    setUserForm((p) => ({ ...p, address: e.target.value }))
                  }
                />
              </label>
              <button type="submit" className="button button-dark" disabled={userSaving}>
                {userSaving ? 'Kaydediliyor...' : 'Kullanıcıyı Güncelle'}
              </button>
            </form>
          )}

          {usersLoading ? (
            <div className="state-box">
              <p className="muted-copy">Kullanıcılar yükleniyor...</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Ad Soyad</th>
                    <th>E-posta</th>
                    <th>Telefon</th>
                    <th>Adres</th>
                    <th>Rol</th>
                    <th>İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    return (
                      <tr key={u.id}>
                        <td>
                          <strong>
                            {u.firstName} {u.lastName}
                          </strong>
                        </td>
                        <td>{u.email}</td>
                        <td>{u.phone}</td>
                        <td className="address-cell">
                          {[u.address, u.district, u.city, u.postalCode].filter(Boolean).join(', ')}
                        </td>
                        <td>
                          {(u.roles || []).map((r) => (
                            <span key={r} className="role-badge">
                              {r}
                            </span>
                          ))}
                        </td>
                        <td className="actions-cell">
                          <button
                            type="button"
                            className="text-link-btn"
                            onClick={() => startEditUser(u)}
                          >
                            Düzenle
                          </button>
                          {u.id !== currentUser?.id && (
                            <>
                              <button
                                type="button"
                                className="text-link-btn danger"
                                onClick={() => handleDeleteUser(u)}
                              >
                                Sil
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          </section>
        )}

        {activeTab === 'moderation' && (
          <AdminModerationTab
            onDataChanged={loadDashboard}
            focusSection={focusSection}
          />
        )}
      </div>

      <AdminOrdersTab
        onDataChanged={loadDashboard}
        isActive={activeTab === 'orders'}
      />
    </main>
  );
}
