import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { getProduct, getProductIdFromSlug, getProductPath, getProductSlug, getProducts } from '../api/products';
import { getProductComments } from '../api/customer';
import { resolveMediaUrl } from '../api/client';
import { useCart } from '../context/CartContext';
import { useInitialData } from '../context/InitialDataContext';
import { FALLBACK_IMAGE, SIZES, formatCurrency, getFirstAvailableSize } from '../utils/format';

function setMeta(selector, attribute, value) {
  let meta = document.head.querySelector(selector);
  if (!meta) {
    meta = document.createElement('meta');
    document.head.appendChild(meta);
  }
  meta.setAttribute(attribute, value);
}

export default function ProductPage() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToCart, items: cartItems, openCart } = useCart();
  const initialData = useInitialData();
  const initialProduct = initialData?.product?.slug === slug ? initialData.product : null;
  const productId = getProductIdFromSlug(slug);
  const [product, setProduct] = useState(initialProduct);
  const [loadError, setLoadError] = useState(initialData?.productError || '');
  const [selectedSize, setSelectedSize] = useState('');
  const [canonicalPath, setCanonicalPath] = useState(initialProduct?.canonicalPath || '');
  const [comments, setComments] = useState(null);
  const [commentsError, setCommentsError] = useState('');
  const [reviewsOpened, setReviewsOpened] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [galleryDirection, setGalleryDirection] = useState('next');
  const commentsRef = useRef(null);
  const galleryTouchStartX = useRef(null);

  const productImages = product?.images?.length
    ? product.images
    : product?.imageUrl
      ? [product.imageUrl]
      : [];
  const hasReviews = Number(product?.reviewCount || 0) > 0;
  const activeImage = productImages[activeImageIndex] || productImages[0];

  function changeGalleryImage(direction) {
    setGalleryDirection(direction);
    setActiveImageIndex((index) => (
      direction === 'next'
        ? (index + 1) % productImages.length
        : (index - 1 + productImages.length) % productImages.length
    ));
  }

  function scrollToReviews() {
    window.requestAnimationFrame(() => {
      commentsRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  }

  function openReviewsAndScroll() {
    setReviewsOpened(true);
    scrollToReviews();
  }

  function handleAddToCart() {
    const alreadyInCart = cartItems.some(
      (item) => item.productId === product.id && item.size === selectedSize
    );
    if (alreadyInCart) {
      openCart();
      return;
    }

    if (addToCart(product, selectedSize, { showNotification: false })) {
      openCart();
    }
  }

  useEffect(() => {
    setActiveImageIndex(0);
  }, [product?.id]);

  useLayoutEffect(() => {
    if (!product || !location.state?.openReviews || !commentsRef.current) return;
    setReviewsOpened(true);
    const frame = window.requestAnimationFrame(() => {
      commentsRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.state, product?.id]);

  useEffect(() => {
    let cancelled = false;
    if (!initialProduct) setProduct(null);
    setLoadError('');
    setCanonicalPath('');
    setReviewsOpened(false);
    setComments(null);
    setCommentsError('');
    getProducts()
      .then(async (products) => {
        if (cancelled) return;
        const findMatchingProduct = (items) => {
          const matchingProduct = items.find(
            (item) => getProductSlug(item, items) === slug
          );
          const legacyProduct = productId
            ? items.find((item) => item.id.toLowerCase().startsWith(productId.toLowerCase()))
            : null;
          return matchingProduct || legacyProduct || null;
        };
        let matchingProduct = findMatchingProduct(products);
        if (!matchingProduct) {
          products = await getProducts({ refresh: true });
          matchingProduct = findMatchingProduct(products);
        }
        if (!matchingProduct) {
          setLoadError('Ürün bulunamadı.');
          return;
        }

        let loadedProduct;
        try {
          loadedProduct = await getProduct(matchingProduct.id);
        } catch (error) {
          if (error.status !== 404) throw error;
          products = await getProducts({ refresh: true });
          matchingProduct = findMatchingProduct(products);
          if (!matchingProduct) {
            setLoadError('Ürün bulunamadı.');
            return;
          }
          loadedProduct = matchingProduct;
        }
        if (cancelled) return;
        setProduct(loadedProduct);
        setSelectedSize(getFirstAvailableSize(loadedProduct.stock));
        const resolvedPath = getProductPath(loadedProduct, products);
        setCanonicalPath(resolvedPath);
        if (window.location.pathname !== resolvedPath) {
          navigate(resolvedPath, { replace: true, state: location.state });
        }
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.message);
      });

    return () => { cancelled = true; };
  }, [initialData?.productError, location.state, productId, slug, navigate]);

  useEffect(() => {
    if (!product?.id || !reviewsOpened || !hasReviews) return undefined;
    let cancelled = false;
    setComments(null);
    setCommentsError('');
    getProductComments(product.id)
      .then((reviews) => {
        if (!cancelled) setComments(Array.isArray(reviews) ? reviews : []);
      })
      .catch((error) => {
        if (!cancelled) {
          setCommentsError(error.message || 'Yorumlar yüklenemedi.');
        }
      });
    return () => { cancelled = true; };
  }, [hasReviews, product?.id, reviewsOpened]);

  const description = useMemo(() => {
    const text = product
      ? `${product.name} | ${product.description?.trim() || 'BS Collection abiye ve gece elbisesi koleksiyonundan özel tasarım.'}`
      : '';
    return text.length > 155 ? `${text.slice(0, 152).trimEnd()}...` : text;
  }, [product]);

  useEffect(() => {
    if (!product) {
      if (loadError) {
        document.title = 'BS Collection | Ürün bulunamadı';
        setMeta('meta[name="robots"]', 'content', 'noindex, nofollow');
      }
      return undefined;
    }

    const canonicalUrl = `https://bsco.tr${canonicalPath || getProductPath(product)}`;
    const title = `BS Collection | ${product.name}`;
    const imageUrl = new URL(product.imageUrl || FALLBACK_IMAGE, window.location.origin).href;
    document.title = title;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[name="robots"]', 'content', 'index, follow, max-image-preview:large');
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', canonicalUrl);
    setMeta('meta[property="og:image"]', 'content', imageUrl);
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('meta[name="twitter:image"]', 'content', imageUrl);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const productSchema = document.createElement('script');
    productSchema.type = 'application/ld+json';
    productSchema.dataset.productSchema = 'true';
    productSchema.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      image: product.images?.length
        ? product.images.map((image) => new URL(resolveMediaUrl(image), window.location.origin).href)
        : [imageUrl],
      sku: product.id,
      brand: { '@type': 'Brand', name: 'BS Collection' },
      ...(Number(product.reviewCount) > 0 && Number.isFinite(Number(product.averageRating)) && {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: Number(product.averageRating).toFixed(1),
          reviewCount: Number(product.reviewCount),
          bestRating: '5',
          worstRating: '1',
        },
      }),
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        priceCurrency: 'TRY',
        price: Number(product.discountPrice || product.price).toFixed(2),
        availability: Object.values(product.stock || {}).some((quantity) => Number(quantity) > 0)
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
      },
    });
    document.head.querySelector('[data-product-schema]')?.remove();
    document.head.appendChild(productSchema);
    return () => productSchema.remove();
  }, [canonicalPath, description, loadError, product]);

  if (loadError) {
    return (
      <main className="product-detail-page section-pad">
        <div className="state-box state-box-error">
          <p className="eyebrow">Ürün yüklenemedi</p>
          <p>{loadError}</p>
          <Link className="button button-dark" to="/collection">Koleksiyona dön</Link>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="product-detail-page section-pad">
        <div className="state-box"><p className="muted-copy">Ürün bilgileri yükleniyor...</p></div>
      </main>
    );
  }

  const availableSizes = SIZES.filter((size) => Number(product.stock?.[size] || 0) > 0);
  const currentPrice = Number(product.discountPrice || product.price);
  const reviewCount = comments === null ? Number(product.reviewCount || 0) : comments.length;
  const averageRating = comments?.length
    ? comments.reduce((total, comment) => total + Number(comment.rating || 0), 0) / comments.length
    : Number(product.averageRating || 0);

  return (
    <main className="product-detail-page">
      <nav className="product-breadcrumb" aria-label="Sayfa konumu">
        <Link to="/">Ana sayfa</Link>
        <span aria-hidden="true">/</span>
        <Link to="/collection">BS Collection</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <div className="product-detail-scroll">
        <section className={`product-detail${productImages.length > 1 ? ' has-gallery' : ''}`}>
          <div className="product-detail-visual-column">
            <div
              className="product-detail-image"
              role="group"
              aria-label="Ürün görselleri"
              onTouchStart={(event) => {
                if (event.touches.length > 1) {
                  galleryTouchStartX.current = null;
                  return;
                }
                galleryTouchStartX.current = event.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(event) => {
                const startX = galleryTouchStartX.current;
                const endX = event.changedTouches[0]?.clientX;
                galleryTouchStartX.current = null;
                if (productImages.length < 2 || startX === null || endX === undefined || Math.abs(endX - startX) < 40) return;
                changeGalleryImage(endX < startX ? 'next' : 'previous');
              }}
            >
              <img
                key={`${product.id}-${activeImageIndex}-${activeImage}`}
                className={`product-gallery-slide is-${galleryDirection}`}
                src={resolveMediaUrl(activeImage) || FALLBACK_IMAGE}
                alt={`${product.name} - BS Collection ürün görseli`}
                fetchpriority="high"
                onError={(event) => {
                  if (event.currentTarget.src !== FALLBACK_IMAGE) event.currentTarget.src = FALLBACK_IMAGE;
                }}
              />
              {productImages.length > 1 && (
                <>
                  <button
                    className="product-gallery-arrow is-previous"
                    type="button"
                    aria-label="Önceki ürün görseli"
                    onClick={() => changeGalleryImage('previous')}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
                  </button>
                  <button
                    className="product-gallery-arrow is-next"
                    type="button"
                    aria-label="Sonraki ürün görseli"
                    onClick={() => changeGalleryImage('next')}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
                  </button>
                </>
              )}
            </div>
            {productImages.length > 1 && (
              <div className="product-gallery-navigation">
                <span className="product-gallery-count" aria-live="polite">
                  <strong>{String(activeImageIndex + 1).padStart(2, '0')}</strong>
                  <i aria-hidden="true">/</i>
                  <span>{String(productImages.length).padStart(2, '0')}</span>
                </span>
                <span className="product-gallery-progress" aria-hidden="true">
                  <i style={{ width: `${((activeImageIndex + 1) / productImages.length) * 100}%` }} />
                </span>
                <span className="product-gallery-navigation-label">GÖRSELLER</span>
              </div>
            )}
            {productImages.length > 1 && (
              <div className="product-gallery-thumbnails" role="group" aria-label="Ürün görseli seç">
                {productImages.map((image, index) => (
                  <button
                    className={`product-gallery-thumbnail${index === activeImageIndex ? ' is-active' : ''}`}
                    key={`${image}-${index}`}
                    type="button"
                    aria-label={`${index + 1}. görseli göster`}
                    aria-pressed={index === activeImageIndex}
                    onClick={() => {
                      setGalleryDirection(index > activeImageIndex ? 'next' : 'previous');
                      setActiveImageIndex(index);
                    }}
                  >
                    <img src={resolveMediaUrl(image)} alt="" loading="lazy" />
                    <span>{String(index + 1).padStart(2, '0')}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="product-detail-copy">
          <p className="eyebrow">BS Collection / BSCO</p>
          <h1>{product.name}</h1>
          <button
            className="product-rating-summary product-detail-reviews-trigger"
            type="button"
            aria-expanded={reviewsOpened}
            aria-controls="product-detail-reviews"
            onClick={openReviewsAndScroll}
          >
            <span className="product-rating-stars" aria-hidden="true">
              {averageRating > 0 ? '★'.repeat(Math.round(averageRating)) : '☆☆☆☆☆'}
            </span>
            <span className="product-rating-count">({reviewCount})</span>
          </button>
          <p className="product-detail-description">{product.description}</p>
          <div className="product-detail-price">
            {product.discountPrice && Number(product.discountPrice) < Number(product.price) && (
              <del>{formatCurrency(product.price)}</del>
            )}
            <strong>{formatCurrency(currentPrice)}</strong>
            {product.discountPrice && Number(product.discountPrice) < Number(product.price) && (
              <small className="product-discount-badge">%{product.discountPercent} indirim</small>
            )}
          </div>

          <div className="product-detail-sizes">
            <span>Beden seçin</span>
            <div className="size-options" role="group" aria-label={`${product.name} beden seçimi`}>
              {SIZES.map((size) => {
                const outOfStock = Number(product.stock?.[size] || 0) <= 0;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={outOfStock}
                    className={`size-option${selectedSize === size ? ' selected' : ''}${
                      outOfStock ? ' is-disabled' : ''
                    }`}
                    aria-pressed={selectedSize === size}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            <select
              className="product-detail-mobile-size-select"
              aria-label={`${product.name} beden seçimi`}
              value={selectedSize}
              onChange={(event) => setSelectedSize(event.target.value)}
            >
              {SIZES.map((size) => {
                const outOfStock = Number(product.stock?.[size] || 0) <= 0;
                return (
                  <option key={size} value={size} disabled={outOfStock}>
                    {size} Beden
                  </option>
                );
              })}
            </select>
            {!availableSizes.length && <p className="muted-copy">Bu ürün şu anda stokta bulunmuyor.</p>}
          </div>

          <div className="product-detail-actions">
            <button
              className="button button-dark product-detail-add"
              type="button"
              disabled={!availableSizes.length}
              onClick={handleAddToCart}
            >
              {availableSizes.length ? 'Sepete ekle' : 'Stokta yok'}
            </button>
            <Link className="button button-outline product-detail-back" to="/collection" aria-label="Koleksiyona dön" title="Koleksiyona dön">
              <span className="product-detail-back-label">Koleksiyona dön</span>
              <svg className="product-detail-back-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 18l-6-6 6-6M9 12h12" />
              </svg>
            </Link>
          </div>
          </div>
        </section>
        <section
          id="product-detail-reviews"
          className={`product-detail-reviews${reviewsOpened ? ' is-open' : ''}`}
          ref={commentsRef}
          aria-labelledby="product-detail-reviews-heading"
        >
          <h2 id="product-detail-reviews-heading" className="product-detail-reviews-label">Değerlendirmeler</h2>
          <div className="product-detail-reviews-content">
            {!hasReviews || (reviewsOpened && comments?.length === 0) ? (
              <p className="muted-copy">Bu tasarım için henüz yorum yapılmamış.</p>
            ) : !reviewsOpened ? (
              <button
                className="muted-copy product-detail-reviews-open-trigger"
                type="button"
                onClick={openReviewsAndScroll}
              >
                Yorumları görüntülemek için tıklayın.
              </button>
            ) : commentsError ? (
              <p className="feedback-msg error" role="alert">{commentsError}</p>
            ) : comments === null ? (
              <p className="muted-copy">Yorumlar yükleniyor...</p>
            ) : comments.length === 0 ? (
              <p className="muted-copy">Bu tasarım için henüz yorum yapılmamış.</p>
            ) : (
              <ul className="product-detail-reviews-list">
                {comments.map((comment) => (
                  <li key={comment.id} className="product-detail-review">
                    <div className="comment-head">
                      <strong>{comment.author}</strong>
                      <span className="comment-stars" aria-label={`${comment.rating} yıldız`}>
                        {'★'.repeat(Number(comment.rating || 0))}
                        {'☆'.repeat(Math.max(0, 5 - Number(comment.rating || 0)))}
                      </span>
                    </div>
                    <p>{comment.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
