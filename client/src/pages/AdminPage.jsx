import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  activateProduct,
  getAdminProducts,
  getAdminDashboard,
  updateAdminUser,
  getAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon,
} from '../api/admin';
import {
  createProduct,
  deactivateProduct,
  updateProduct,
} from '../api/products';
import { resolveMediaUrl } from '../api/client';
import { uploadMedia } from '../api/siteContent';
import { deleteUser, getAllUsers } from '../api/users';
import AdminModerationTab from '../components/admin/AdminModerationTab';
import AdminOrdersTab from '../components/admin/AdminOrdersTab';
import AdminCampaignTab from '../components/admin/AdminCampaignTab';
import SiteContentEditorTab from '../components/admin/SiteContentEditorTab';
import PhoneInput, { isValidPhoneNumber } from '../components/PhoneInput';
import SearchableSelect from '../components/SearchableSelect';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  FALLBACK_IMAGE,
  SIZES,
  formatCurrency,
  formatDate,
  formatDateTimeLocal,
  dateTimeLocalToIso,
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
  discountPrice: '',
  discountPercent: '',
  description: '',
  imagePaths: [],
  stock: { '34': 0, '36': 2, '38': 2, '40': 1, '42': 0 },
};

export default function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    ['content', 'products', 'coupons', 'campaign', 'orders', 'users', 'moderation'].includes(tabParam)
      ? tabParam
      : 'content'
  );
  const focusSection = searchParams.get('section');
  const { user: currentUser } = useAuth();
  const { notifyProductsChanged } = useCart();

  useEffect(() => {
    if (['content', 'products', 'coupons', 'campaign', 'orders', 'users', 'moderation'].includes(tabParam)) {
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

  // Coupons state
  const [coupons, setCoupons] = useState([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [couponsError, setCouponsError] = useState('');
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [couponForm, setCouponForm] = useState({
    code: '',
    percent: '',
    active: true,
    expiresAt: '',
  });
  const [couponSaving, setCouponSaving] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState({ type: '', text: '' });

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

  const loadCoupons = useCallback(async () => {
    setCouponsLoading(true);
    setCouponsError('');
    try {
      const data = await getAdminCoupons();
      setCoupons(Array.isArray(data) ? data : []);
    } catch (err) {
      setCouponsError(err.message);
    } finally {
      setCouponsLoading(false);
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
    if (activeTab === 'coupons') {
      loadCoupons();
    }
  }, [activeTab, loadUsers, loadCoupons]);

  function startEditProduct(product) {
    setEditingProductId(product.id);
    const discountPrice = product.discountPrice != null ? String(product.discountPrice) : '';
    const discountPercent = product.discountPercent != null
      ? String(product.discountPercent)
      : '';
    setProductForm({
      name: product.name || '',
      price: String(product.price ?? ''),
      discountPrice,
      discountPercent,
      description: product.description || '',
      imagePaths: product.images?.filter((image) => image.startsWith('/media/')) || [],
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

  async function handleProductImageUpload(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    if (files.some((file) => file.size > MAX_PRODUCT_IMAGE_SIZE)) {
      setProductFeedback({ type: 'error', text: 'Görsel dosyası 5 MB veya daha küçük olmalıdır.' });
      return;
    }
    setProductUploading(true);
    setProductFeedback({ type: '', text: '' });
    try {
      let uploadedCount = 0;
      for (const file of files) {
        const res = await uploadMedia(file);
        if (!res?.path) throw new Error('Görsel yükleme yanıtı geçersiz.');
        setProductForm((current) => ({
          ...current,
          imagePaths: [...current.imagePaths, res.path],
        }));
        uploadedCount += 1;
      }
      setProductFeedback({
        type: 'success',
        text: `${uploadedCount} ürün görseli yüklendi.`,
      });
    } catch (err) {
      setProductFeedback({ type: 'error', text: err.message });
    } finally {
      setProductUploading(false);
    }
  }

  function moveProductImage(index, offset) {
    setProductForm((current) => {
      const targetIndex = index + offset;
      if (targetIndex < 0 || targetIndex >= current.imagePaths.length) return current;
      const imagePaths = [...current.imagePaths];
      [imagePaths[index], imagePaths[targetIndex]] = [imagePaths[targetIndex], imagePaths[index]];
      return { ...current, imagePaths };
    });
  }

  function removeProductImage(index) {
    setProductForm((current) => ({
      ...current,
      imagePaths: current.imagePaths.filter((_, imageIndex) => imageIndex !== index),
    }));
  }

  async function handleProductSubmit(e) {
    e.preventDefault();
    if (!productForm.imagePaths.length) {
      setProductFeedback({ type: 'error', text: 'Ürün kaydetmeden önce görsel dosyası yükleyin.' });
      return;
    }
    const price = Number(productForm.price);
    const discountPrice = productForm.discountPrice ? Number(productForm.discountPrice) : null;
    if (!Number.isFinite(price) || price <= 0) {
      setProductFeedback({ type: 'error', text: 'Geçerli bir normal fiyat girin.' });
      return;
    }
    if (discountPrice != null && (!Number.isFinite(discountPrice) || discountPrice <= 0 || discountPrice >= price)) {
      setProductFeedback({ type: 'error', text: 'İndirimli fiyat normal fiyattan düşük olmalıdır.' });
      return;
    }
    setProductSaving(true);
    setProductFeedback({ type: '', text: '' });

    const payload = {
      name: productForm.name.trim(),
      price,
      discountPrice,
      description: productForm.description.trim(),
      images: productForm.imagePaths,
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

  function startEditCoupon(coupon) {
      setEditingCouponId(coupon.id);
      setCouponForm({
        code: coupon.code || '',
        percent: String(coupon.percent ?? ''),
        active: coupon.active !== false,
        expiresAt: formatDateTimeLocal(coupon.expiresAt),
      });
      setCouponFeedback({ type: '', text: '' });
    }

    function resetCouponForm() {
      setEditingCouponId(null);
      setCouponForm({ code: '', percent: '', active: true, expiresAt: '' });
      setCouponFeedback({ type: '', text: '' });
    }

  async function handleCouponSubmit(e) {
      e.preventDefault();
      const percent = Number(couponForm.percent);
      if (!couponForm.code.trim() || !Number.isInteger(percent) || percent < 1 || percent > 90) {
        setCouponFeedback({ type: 'error', text: 'Kod girin ve indirim oranını 1-90 arasında seçin.' });
        return;
      }
      setCouponSaving(true);
      setCouponFeedback({ type: '', text: '' });
      const expiresAt = couponForm.expiresAt
        ? dateTimeLocalToIso(couponForm.expiresAt)
        : null;
      if (couponForm.expiresAt && !expiresAt) {
        setCouponFeedback({
          type: 'error',
          text: 'Geçerli bir son kullanım tarihi ve saati girin (Türkiye saati).',
        });
        return;
      }
      const payload = {
        code: couponForm.code.trim(),
        percent,
        active: couponForm.active,
        expiresAt,
      };
      try {
        if (editingCouponId) {
          await updateAdminCoupon(editingCouponId, payload);
          setCouponFeedback({ type: 'success', text: 'İndirim kodu güncellendi.' });
        } else {
          await createAdminCoupon(payload);
          setCouponFeedback({ type: 'success', text: 'İndirim kodu oluşturuldu.' });
        }
        resetCouponForm();
        await loadCoupons();
      } catch (err) {
        setCouponFeedback({ type: 'error', text: err.message });
      } finally {
        setCouponSaving(false);
      }
    }

  async function handleDeleteCoupon(coupon) {
      if (!window.confirm(`"${coupon.code}" indirim kodunu silmek istiyor musunuz?`)) return;
      try {
        await deleteAdminCoupon(coupon.id);
        if (editingCouponId === coupon.id) resetCouponForm();
        await loadCoupons();
      } catch (err) {
        setCouponFeedback({ type: 'error', text: err.message });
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
          aria-selected={activeTab === 'coupons'}
          className={`filter-button${activeTab === 'coupons' ? ' active' : ''}`}
          onClick={() => switchAdminTab('coupons')}
        >
          İndirim Kodları <span>{coupons.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'campaign'}
          className={`filter-button${activeTab === 'campaign' ? ' active' : ''}`}
          onClick={() => switchAdminTab('campaign')}
        >
          Kampanya E-postası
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
          Yorumlar ve Mesajlar{' '}
          {dashboard?.unreadMessages > 0 ? <span>{dashboard.unreadMessages}</span> : null}
        </button>
      </div>

      <div key={activeTab} className="admin-tab-content">
        {activeTab === 'content' && <SiteContentEditorTab />}
        {activeTab === 'campaign' && <AdminCampaignTab isActive={activeTab === 'campaign'} />}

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

            <div className="admin-price-grid">
              <label>
                Normal Fiyat (₺)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  placeholder="Ürünün indirimsiz fiyatı"
                  value={productForm.price}
                  onChange={(e) => {
                    const price = e.target.value;
                    setProductForm((p) => {
                      const percent = Number(p.discountPercent);
                      const discountPrice = price && percent > 0
                        ? (Number(price) * (100 - percent) / 100).toFixed(2)
                        : p.discountPrice;
                      return { ...p, price, discountPrice };
                    });
                  }}
                />
              </label>
              <label>
                İndirimli Fiyat (₺)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={productForm.discountPrice}
                  onChange={(e) => {
                    const discountPrice = e.target.value;
                    setProductForm((p) => {
                      const price = Number(p.price);
                      const sale = Number(discountPrice);
                      if (price > 0 && sale > 0 && sale < price) {
                        const percent = Math.min(
                          90,
                          Math.max(1, Math.round((1 - sale / price) * 100)),
                        );
                        return { ...p, discountPrice, discountPercent: String(percent) };
                      }
                      return {
                        ...p,
                        discountPrice,
                        discountPercent: discountPrice === '' ? '' : p.discountPercent,
                      };
                    });
                  }}
                />
              </label>
              <label>
                İndirim Oranı (%)
                <input
                  type="number"
                  min="1"
                  max="90"
                  step="1"
                  placeholder="Örn. 30"
                  value={productForm.discountPercent}
                  onChange={(e) => {
                    const rawPercent = e.target.value;
                    const discountPercent = rawPercent === ''
                      ? ''
                      : String(Math.min(90, Math.max(1, Number(rawPercent))));
                    setProductForm((p) => {
                      const price = Number(p.price);
                      const nextDiscountPrice = price > 0 && Number(discountPercent) > 0
                        ? (price * (100 - Number(discountPercent)) / 100).toFixed(2)
                        : '';
                      return { ...p, discountPercent, discountPrice: nextDiscountPrice };
                    });
                  }}
                />
              </label>
            </div>

            <label>
              Açıklama / Kumaş ve Koleksiyon Detayı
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

            <div className="product-admin-gallery">
              <div className="product-admin-gallery-head">
                <span className="cms-field">
                  <span>Ürün görselleri</span>
                  <span className="muted-copy">
                    {productForm.imagePaths.length
                      ? `${productForm.imagePaths.length} görsel · Sıralamayı oklarla değiştirebilirsiniz`
                      : 'Henüz görsel yüklenmedi'}
                  </span>
                </span>
                <label className={`cms-upload-btn${productUploading ? ' is-disabled' : ''}`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                  </svg>
                  {productUploading ? 'Yükleniyor...' : 'Görsel ekle'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    disabled={productUploading}
                    hidden
                    onChange={(e) => {
                      handleProductImageUpload(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              {productForm.imagePaths.length > 0 && (
                <div className="product-admin-gallery-list" role="list" aria-label="Ürün görsel sıralaması">
                  {productForm.imagePaths.map((imagePath, index) => (
                    <div className="product-admin-gallery-item" key={`${imagePath}-${index}`} role="listitem">
                      <img src={resolveMediaUrl(imagePath) || FALLBACK_IMAGE} alt={`Ürün görseli ${index + 1}`} />
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <div className="product-admin-gallery-actions">
                        <button
                          type="button"
                          aria-label={`${index + 1}. görseli öne taşı`}
                          disabled={index === 0}
                          onClick={() => moveProductImage(index, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          aria-label={`${index + 1}. görseli arkaya taşı`}
                          disabled={index === productForm.imagePaths.length - 1}
                          onClick={() => moveProductImage(index, 1)}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          aria-label={`${index + 1}. görseli kaldır`}
                          onClick={() => removeProductImage(index)}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <span className="muted-copy">JPG, PNG, WEBP veya GIF · Her görsel en fazla 5 MB</span>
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
                        <div>
                          {product.discountPrice && Number(product.discountPrice) < Number(product.price) && (
                            <>
                              <small className="product-price-original admin-original-price">
                                {formatCurrency(product.price)}
                              </small>
                              <strong className="product-price-discount">
                                {formatCurrency(product.discountPrice)}
                              </strong>
                            </>
                          )}
                          {(!product.discountPrice || Number(product.discountPrice) >= Number(product.price)) && (
                            <strong>{formatCurrency(product.price)}</strong>
                          )}
                          {product.discountPercent != null && (
                            <small className="product-discount-badge admin-discount-badge">
                              %{product.discountPercent} indirim
                            </small>
                          )}
                        </div>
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

        {activeTab === 'coupons' && (
          <section className="dashboard-section admin-products-layout">
            <form className="editorial-form admin-form-card" onSubmit={handleCouponSubmit}>
              <div className="admin-form-head">
                <p className="eyebrow">
                  {editingCouponId ? 'İndirim Kodunu Düzenle' : 'Yeni İndirim Kodu'}
                </p>
                {editingCouponId && (
                  <button type="button" className="text-link-btn" onClick={resetCouponForm}>
                    Vazgeç
                  </button>
                )}
              </div>

              <label>
                İndirim Kodu
                <input
                  type="text"
                  required
                  maxLength={40}
                  placeholder="Örn. YAZ2027"
                  value={couponForm.code}
                  onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                />
              </label>
              <label>
                İndirim Oranı (%)
                <input
                  type="number"
                  required
                  min="1"
                  max="90"
                  value={couponForm.percent}
                  onChange={(e) => setCouponForm((p) => ({ ...p, percent: e.target.value }))}
                />
              </label>
              <label className="coupon-expiry-field">
                <span className="coupon-expiry-title">Son kullanım <span>İSTEĞE BAĞLI</span></span>
                <span className="coupon-expiry-control">
                  <input
                    type="datetime-local"
                    value={couponForm.expiresAt}
                    onChange={(e) => setCouponForm((p) => ({ ...p, expiresAt: e.target.value }))}
                  />
                </span>
                <small className="coupon-expiry-hint">Tarih ve saat Türkiye saatine göre uygulanır.</small>
              </label>
              <label className="stock-input-box">
                <span>Kodu Aktifleştir</span>
                <input
                  type="checkbox"
                  checked={couponForm.active}
                  onChange={(e) => setCouponForm((p) => ({ ...p, active: e.target.checked }))}
                />
              </label>
              {couponFeedback.text && (
                <p className={`feedback-msg ${couponFeedback.type}`}>{couponFeedback.text}</p>
              )}
              <button type="submit" className="button button-dark" disabled={couponSaving}>
                {couponSaving
                  ? 'Kaydediliyor...'
                  : editingCouponId
                    ? 'Değişiklikleri Kaydet'
                    : 'İndirim Kodu Oluştur'}
              </button>
            </form>

            <div className="admin-list-col">
              <p className="eyebrow">Tanımlı İndirim Kodları</p>
              {couponsLoading ? (
                <div className="state-box"><p className="muted-copy">Kodlar yükleniyor...</p></div>
              ) : couponsError ? (
                <div className="state-box state-box-error"><p>{couponsError}</p></div>
              ) : coupons.length === 0 ? (
                <div className="state-box"><p className="muted-copy">Henüz indirim kodu tanımlanmamış.</p></div>
              ) : (
                <div className="admin-product-list">
                  {coupons.map((coupon) => (
                    <article key={coupon.id} className="admin-product-row">
                      <div className="admin-product-body" style={{ width: '100%' }}>
                        <div className="admin-product-top">
                          <div>
                            <h3>{coupon.code}</h3>
                            <span className={`status-badge ${coupon.active ? 'status-completed' : 'status-cancelled'}`}>
                              {coupon.active ? 'Aktif' : 'Pasif'}
                            </span>
                          </div>
                          <strong>%{coupon.percent}</strong>
                        </div>
                        <p className="muted-copy">
                          {coupon.expiresAt
                            ? `Son kullanım: ${formatDate(coupon.expiresAt)}`
                            : 'Son kullanım tarihi yok'}
                        </p>
                        <div className="admin-row-actions">
                          <button type="button" className="text-link-btn" onClick={() => startEditCoupon(coupon)}>
                            Düzenle
                          </button>
                          <button type="button" className="text-link-btn danger" onClick={() => handleDeleteCoupon(coupon)}>
                            Sil
                          </button>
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
