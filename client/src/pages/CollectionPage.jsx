import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getProducts } from '../api/products';
import EditorialSections from '../components/EditorialSections';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSiteContent } from '../context/SiteContentContext';
import { SIZES } from '../utils/format';

export default function CollectionPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sizeFilter, setSizeFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeProduct, setActiveProduct] = useState(null);
  const openedProductId = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const { productsVersion } = useCart();
  const { content } = useSiteContent();
  const collection = content.collection || {};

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
    return products.filter((product) => {
      const matchesSize =
        sizeFilter === 'all' || Number(product.stock?.[sizeFilter] ?? 0) > 0;
      const matchesQuery =
        !query ||
        product.name?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query);
      return matchesSize && matchesQuery;
    });
  }, [products, sizeFilter, searchTerm]);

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
            <p className="eyebrow">
              {collection.eyebrow === 'BSCO / 02 — Edit'
                ? 'BS Collection / 01'
                : collection.eyebrow || 'BS Collection / 01'}
            </p>
            <h2>
              {collection.titleLine1}
              <br />
              <em>{collection.titleEmphasis}</em>
            </h2>
          </div>
          <p className="heading-note">
            {collection.noteLine1}
            {collection.noteLine2 ? (
              <>
                <br />
                {collection.noteLine2}
              </>
            ) : null}
          </p>
        </div>

        <div className="collection-bar">
          <div className="collection-tools" role="group" aria-label="Beden filtreleri">
            <button
              type="button"
              className={`filter-button${sizeFilter === 'all' ? ' active' : ''}`}
              onClick={() => setSizeFilter('all')}
            >
              Tümü <span>{products.length}</span>
            </button>
            {SIZES.map((size) => {
              const count = products.filter(
                (product) => Number(product.stock?.[size] ?? 0) > 0
              ).length;
              return (
                <button
                  key={size}
                  type="button"
                  className={`filter-button${sizeFilter === size ? ' active' : ''}`}
                  onClick={() => setSizeFilter(size)}
                >
                  Beden {size} <span>{count}</span>
                </button>
              );
            })}
          </div>

          <div className="collection-search">
            <input
              type="search"
              placeholder={collection.searchPlaceholder || 'Tasarım veya kumaş ara...'}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Koleksiyonda ara"
            />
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

      <EditorialSections includeAtelier={false} />

      {activeProduct && (
        <ProductModal product={activeProduct} onClose={closeProductModal} />
      )}
    </main>
  );
}
