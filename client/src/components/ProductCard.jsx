import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import {
  FALLBACK_IMAGE,
  SIZES,
  formatCurrency,
  getFirstAvailableSize,
} from '../utils/format';

export default function ProductCard({
  product,
  index,
  onOpenDetail,
  suppressFavoriteToast = false,
}) {
  const [selectedSize, setSelectedSize] = useState(() =>
    getFirstAvailableSize(product.stock)
  );
  const [favBusy, setFavBusy] = useState(false);

  const { isAuthenticated } = useAuth();
  const { addToCart, showToast } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const navigate = useNavigate();

  const favorite = isFavorite(product.id);
  const stockForSelected = Number(product.stock?.[selectedSize] ?? 0);
  const reviewCount = Number(product.reviewCount || 0);
  const averageRating = Number(product.averageRating || 0);

  useEffect(() => {
    if (Number(product.stock?.[selectedSize] ?? 0) <= 0) {
      setSelectedSize(getFirstAvailableSize(product.stock));
    }
  }, [product.stock, selectedSize]);

  function handleAdd(e) {
    e.stopPropagation();
    addToCart(product, selectedSize);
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
    <article
      className={`product-card ${index % 3 === 1 ? 'product-card-offset' : ''}`}
    >
      <div
        className="product-image"
        onClick={() => onOpenDetail(product)}
      >
        <img
          src={product.imageUrl || FALLBACK_IMAGE}
          alt={`${product.name} balık abiye`}
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_IMAGE) {
              e.currentTarget.src = FALLBACK_IMAGE;
            }
          }}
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
          {favorite ? '♥' : '♡'}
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
            {stockForSelected <= 0 ? 'Tükendi' : 'Sepete ekle'}
          </span>
        </button>
      </div>

      <div className="product-meta">
        <h3 onClick={() => onOpenDetail(product)} style={{ cursor: 'pointer' }}>
          {product.name}
        </h3>
        <p>{product.description || 'Özel tasarım koleksiyon'}</p>
        <span className="price">{formatCurrency(product.price)}</span>
        <button
          type="button"
          className="product-rating-summary"
          onClick={() => onOpenDetail(product)}
          aria-label={`${product.name}: ${reviewCount > 0 ? `${averageRating.toFixed(1)} puan, ${reviewCount} değerlendirme` : 'Henüz değerlendirme yok'}. Ürün yorumlarını aç`}
        >
          <span className="product-rating-stars" aria-hidden="true">
            {reviewCount > 0 ? '★'.repeat(Math.round(averageRating)) : '☆☆☆☆☆'}
          </span>
          <span>
            {reviewCount > 0
              ? `${averageRating.toFixed(1)} · ${reviewCount} değerlendirme`
              : 'Henüz değerlendirme yok'}
          </span>
        </button>

        <div className="size-picker">
          <div className="size-picker-head">
            <span>Beden seçin</span>
            {stockForSelected > 0 ? (
              <span className="stock-hint">{stockForSelected} adet stokta</span>
            ) : (
              <span className="stock-hint out">Stokta yok</span>
            )}
          </div>
          <div
            className="size-options"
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
      </div>
    </article>
  );
}
