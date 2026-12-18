import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { getProductPath } from '../api/products';
import {
  FALLBACK_IMAGE,
  SIZES,
  formatCurrency,
  getFirstAvailableSize,
} from '../utils/format';

export default function ProductCard({
  product,
  index,
  allProducts = [],
  suppressFavoriteToast = false,
}) {
  const [selectedSize, setSelectedSize] = useState(() =>
    getFirstAvailableSize(product.stock)
  );
  const [favBusy, setFavBusy] = useState(false);

  const { isAuthenticated } = useAuth();
  const { addToCart, items: cartItems, openCart, showToast } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const navigate = useNavigate();

  const favorite = isFavorite(product.id);
  const stockForSelected = Number(product.stock?.[selectedSize] ?? 0);
  const reviewCount = Number(product.reviewCount || 0);
  const averageRating = Number(product.averageRating || 0);
  const productPath = getProductPath(product, allProducts);

  useEffect(() => {
    if (Number(product.stock?.[selectedSize] ?? 0) <= 0) {
      setSelectedSize(getFirstAvailableSize(product.stock));
    }
  }, [product.stock, selectedSize]);

  function handleAdd(e) {
    e.stopPropagation();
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

  async function handleFavorite(e) {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (favBusy) return;
    setFavBusy(true);
    try {
      const added = await toggleFavorite(product.id, product);
      if (!suppressFavoriteToast) {
        showToast(
          product.name,
          added ? 'Favorilerinize eklendi' : 'Favorilerinizden çıkarıldı',
          false
        );
      }
    } catch (err) {
      showToast('Favori güncellenemedi', err.message, false);
    } finally {
      setFavBusy(false);
    }
  }

  return (
    <article className={`product-card ${index % 3 === 1 ? 'product-card-offset' : ''}`}>
      <div className="product-image">
        <img
          src={product.imageUrl || FALLBACK_IMAGE}
          alt={`${product.name} - BS Collection tasarımı`}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_IMAGE) {
              e.currentTarget.src = FALLBACK_IMAGE;
            }
          }}
        />
        <Link
          className="product-image-open"
          to={productPath}
          aria-label={`${product.name} ürün detaylarını aç`}
        />
        <span className="product-number">
          {String(index + 1).padStart(2, '0')}
        </span>
        <button
          type="button"
          className={`favorite-btn${favorite ? ' is-favorite' : ''}`}
          aria-label={favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
          aria-pressed={favorite}
          disabled={favBusy}
          onClick={handleFavorite}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
          </svg>
        </button>
        <button
          className="add-to-cart"
          type="button"
          aria-label={`${product.name} ürününü sepete ekle`}
          disabled={stockForSelected <= 0}
          onClick={handleAdd}
        >
          <svg className="bag-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 8h14l1 13H4L5 8Z" />
            <path d="M9 9V6a3 3 0 0 1 6 0v3" />
          </svg>
          <span className="add-label">
            {stockForSelected <= 0 ? 'Stokta yok' : 'Sepete ekle'}
          </span>
        </button>
      </div>

      <div className="product-meta">
        <div className="product-title-row">
          <h3>
            <Link
              className="product-title-button"
              to={productPath}
            >
              {product.name}
            </Link>
          </h3>
        </div>
        <button
          type="button"
          className="product-rating-summary"
          onClick={() => navigate(productPath, { state: { openReviews: true } })}
          aria-label={`${product.name}: ${reviewCount > 0 ? `${averageRating.toFixed(1)} puan, ${reviewCount} yorum` : '0 yorum'}. Ürün yorumlarını aç`}
        >
          <span className="product-rating-stars" aria-hidden="true">
            {reviewCount > 0 ? '★'.repeat(Math.round(averageRating)) : '☆☆☆☆☆'}
          </span>
          <span className="product-rating-count">({reviewCount})</span>
        </button>
        <p>{product.description || 'Özel tasarım koleksiyon'}</p>
        <span className="price">
          {product.discountPrice && Number(product.discountPrice) < Number(product.price) ? (
            <span className="product-price-row">
              <span className="product-price-main">
                <span className="product-price-original">{formatCurrency(product.price)}</span>
                <strong className="product-price-discount">{formatCurrency(product.discountPrice)}</strong>
              </span>
              <small className="product-discount-badge">
                %{product.discountPercent} indirim
              </small>
            </span>
          ) : formatCurrency(product.price)}
        </span>
        <div className="size-picker">
          <div className="size-picker-head">
            <span className="size-picker-label">Beden seçin</span>
          </div>
          <div className="desktop-size-row">
            <div
              className="size-options desktop-size-options"
              role="group"
              aria-label={`${product.name} beden seçimi`}
            >
              {SIZES.map((size) => {
                const qty = Number(product.stock?.[size] ?? 0);
                const outOfStock = qty <= 0;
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
          </div>
          <select
            className="mobile-size-select"
            aria-label={`${product.name} beden seçimi`}
            value={selectedSize}
            onChange={(event) => setSelectedSize(event.target.value)}
          >
            {SIZES.map((size) => {
              const outOfStock = Number(product.stock?.[size] ?? 0) <= 0;
              return (
                <option key={size} value={size} disabled={outOfStock}>
                  {size} Beden
                </option>
              );
            })}
          </select>
        </div>
      </div>
    </article>
  );
}
