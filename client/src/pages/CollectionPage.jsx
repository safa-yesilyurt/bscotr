import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getProducts } from '../api/products';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useInitialData } from '../context/InitialDataContext';
import { useSiteContent } from '../context/SiteContentContext';
import { SIZES } from '../utils/format';

export default function CollectionPage() {
  const initialData = useInitialData();
  const [products, setProducts] = useState(() => initialData?.products || []);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState('');
  const [sizeFilter, setSizeFilter] = useState('all');
  const [draftSizeFilter, setDraftSizeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [draftSortBy, setDraftSortBy] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeProduct, setActiveProduct] = useState(null);
  const filterRef = useRef(null);
  const openedProductId = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const { productsVersion } = useCart();
  const { content } = useSiteContent();
  const collection = content.collection || {};

  useEffect(() => {
    if (!filtersOpen) return undefined;
    function handleOutsideClick(event) {
      if (!filterRef.current?.contains(event.target)) {
        setFiltersOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, [filtersOpen]);

  useEffect(() => {
    let cancelled = false;
    getProducts()
      .then((data) => {
        if (!cancelled) {
          setProducts(Array.isArray(data) ? data : []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productsVersion]);

  useEffect(() => {
    const productId = searchParams.get('productId');
    if (!productId) {
      openedProductId.current = null;
      return;
    }
    if (openedProductId.current === productId) return;
    const product = products.find((item) => item.id === productId);
    if (product) {
      openedProductId.current = productId;
      setActiveProduct(product);
    }
  }, [products, searchParams]);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesSize =
        sizeFilter === 'all' || Number(product.stock?.[sizeFilter] ?? 0) > 0;
      const matchesQuery =
        !query ||
        product.name?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query);
      return matchesSize && matchesQuery;
    });
    return filtered.sort((first, second) => {
      if (sortBy === 'price-asc' || sortBy === 'price-desc') {
        const priceOf = (product) => {
          const price = Number(product.price || 0);
          const discountPrice = Number(product.discountPrice || 0);
          return discountPrice > 0 && discountPrice < price ? discountPrice : price;
        };
        return (sortBy === 'price-asc' ? 1 : -1) * (priceOf(first) - priceOf(second));
      }
      if (sortBy === 'best-selling') {
        return Number(second.unitsSold || 0) - Number(first.unitsSold || 0);
      }
      if (sortBy === 'most-reviewed') {
        return Number(second.reviewCount || 0) - Number(first.reviewCount || 0);
      }
      return 0;
    });
  }, [products, sizeFilter, searchTerm, sortBy]);

  function closeProductModal() {
    setActiveProduct(null);
    openedProductId.current = null;
    if (searchParams.has('productId')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('productId');
      setSearchParams(nextParams, { replace: true });
    }
  }

  return (
    <main className="collection-page">
      <section className="collection section-pad" id="collection">
        <div className="section-heading">
          <div>
            <p className="eyebrow">BS Collection / 01</p>
            <h2>
              Bu gecenin
              <br />
              <em>favorileri.</em>
            </h2>
          </div>
        </div>
        <div className="collection-bar">
          <div className="collection-search">
            <input
              type="search"
              placeholder={collection.searchPlaceholder || 'Tasarım ara...'}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Koleksiyonda ara"
            />
          </div>
          <div className="collection-filter" ref={filterRef}>
            <button
              type="button"
              className={`collection-filter-trigger${filtersOpen ? ' is-open' : ''}`}
              aria-expanded={filtersOpen}
              aria-controls="collection-filters"
              onClick={() => {
                if (!filtersOpen) {
                  setDraftSortBy(sortBy);
                  setDraftSizeFilter(sizeFilter);
                }
                setFiltersOpen((open) => !open);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 6h16M7 12h10m-7 6h4" />
              </svg>
              <span>Filtrele & sırala</span>
            </button>
            {filtersOpen && (
              <div className="collection-filter-panel" id="collection-filters">
                <label>
                  Sıralama
                  <select value={draftSortBy} onChange={(event) => setDraftSortBy(event.target.value)}>
                    <option value="featured">Öne çıkanlar</option>
                    <option value="price-asc">Fiyat: artan</option>
                    <option value="price-desc">Fiyat: azalan</option>
                    <option value="best-selling">En çok satanlar</option>
                    <option value="most-reviewed">En çok değerlendirilenler</option>
                  </select>
                </label>
                <label>
                  Ölçü
                  <select
                    value={draftSizeFilter}
                    onChange={(event) => setDraftSizeFilter(event.target.value)}
                    aria-label="Ölçüye göre filtrele"
                  >
                    <option value="all">Tüm ölçüler</option>
                    {SIZES.map((size) => (
                      <option key={size} value={size}>{size} Beden</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="button button-dark collection-filter-apply"
                  onClick={() => {
                    setSortBy(draftSortBy);
                    setSizeFilter(draftSizeFilter);
                    setFiltersOpen(false);
                  }}
                >
                  Filtrele
                </button>
              </div>
            )}
          </div>
        </div>

        {loading && products.length === 0 ? (
          <div className="state-box">
            <p className="eyebrow">Koleksiyon yükleniyor</p>
            <p className="muted-copy">Seçkin tasarımlar hazırlanıyor...</p>
          </div>
        ) : error && products.length === 0 ? (
          <div className="state-box state-box-error">
            <p className="eyebrow">Bağlantı hatası</p>
            <p>{error}</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="state-box">
            <p className="eyebrow">Sonuç bulunamadı</p>
            <p className="muted-copy">
              {products.length === 0
                ? 'Henüz stokta aktif ürün bulunmuyor.'
                : 'Seçtiğiniz filtreye uygun tasarım bulunamadı.'}
            </p>
            {products.length === 0 && isAdmin && (
              <Link to="/admin" className="button button-dark" style={{ marginTop: 18 }}>
                Admin panelinden ürün ekle
              </Link>
            )}
          </div>
        ) : (
          <div className="product-grid" id="productGrid">
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                allProducts={products}
                onOpenDetail={setActiveProduct}
              />
            ))}
          </div>
        )}
        {error && products.length > 0 && (
          <p className="muted-copy" role="status">
            Stok bilgisi şu anda güncellenemedi. Mevcut ürün bilgileri gösteriliyor.
          </p>
        )}
      </section>

      {activeProduct && (
        <ProductModal product={activeProduct} onClose={closeProductModal} />
      )}
    </main>
  );
}
