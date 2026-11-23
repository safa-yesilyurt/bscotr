import { useState } from 'react';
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

export default function ProductCard({ product, index, onOpenDetail }) {
  const [selectedSize, setSelectedSize] = useState(() =>
    getFirstAvailableSize(product.stock)
  );
  const [justAdded, setJustAdded] = useState(false);
  const [favBusy, setFavBusy] = useState(false);

  const { isAuthenticated } = useAuth();
  const { addToCart, showToast } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const navigate = useNavigate();

  const favorite = isFavorite(product.id);
  const stockForSelected = Number(product.stock?.[selectedSize] ?? 0);

  function handleAdd(e) {
    e.stopPropagation();
    const ok = addToCart(product, selectedSize);
    if (ok) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1400);
    }
  }

  async function handleFavorite(e) {
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Favoriler için giriş yapın', 'Hesabınıza yönlendiriliyorsunuz', false);
      navigate('/login');
      return;
    }
    if (favBusy) return;
    setFavBusy(true);
    try {
      const added = await toggleFavorite(product.id);
      showToast(
        product.name,
        added ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı',
        false
      );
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
      <div className="product-image" onClick={() => onOpenDetail(product)}>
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
          className={`add-to-cart${justAdded ? ' is-added' : ''}`}
          type="button"
          aria-label={`${product.name} ürününü sepete ekle`}
          disabled={stockForSelected <= 0}
          onClick={handleAdd}
        >
          <span className="bag-icon" aria-hidden="true"></span>
          <span className="add-label">
            {stockForSelected <= 0
              ? 'Tükendi'
              : justAdded
              ? 'Sepete eklendi'
              : 'Sepete ekle'}
          </span>
        </button>
      </div>

      <div className="product-meta">
        <h3 onClick={() => onOpenDetail(product)} style={{ cursor: 'pointer' }}>
          {product.name}
        </h3>
        <p>{product.description || 'Özel tasarım koleksiyon'}</p>
        <span className="price">{formatCurrency(product.price)}</span>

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
