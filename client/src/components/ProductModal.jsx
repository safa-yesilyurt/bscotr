import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { addProductComment, getProductComments, getPurchases } from '../api/customer';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import {
  FALLBACK_IMAGE,
  SIZES,
  formatCurrency,
  formatDate,
  getFirstAvailableSize,
} from '../utils/format';

export default function ProductModal({ product, onClose }) {
  const [selectedSize, setSelectedSize] = useState(() =>
    getFirstAvailableSize(product?.stock)
  );
  const [statusMessage, setStatusMessage] = useState('');
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [reviewEligibility, setReviewEligibility] = useState('loading');
  const [commentText, setCommentText] = useState('');
  const [rating, setRating] = useState(5);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentFeedback, setCommentFeedback] = useState({ type: '', text: '' });
  const [favBusy, setFavBusy] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const commentsListRef = useRef(null);

  const { isAuthenticated } = useAuth();
  const { addToCart, openCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    if (!product) return;
    setSelectedSize(getFirstAvailableSize(product.stock));
    setStatusMessage('');
    setCommentText('');
    setRating(5);
    setShowAllComments(false);
    setCommentFeedback({ type: '', text: '' });
    setReviewEligibility(isAuthenticated ? 'loading' : 'unauthenticated');

    let cancelled = false;
    setCommentsLoading(true);
    getProductComments(product.id)
      .then((data) => {
        if (!cancelled) setComments(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setComments([]);
      })
      .finally(() => {
        if (!cancelled) setCommentsLoading(false);
      });

    if (isAuthenticated) {
      getPurchases()
        .then((orders) => {
          if (cancelled) return;
          const eligible = Array.isArray(orders) && orders.some(
            (order) =>
              order.status === 'COMPLETED' &&
              (order.items || []).some(
                (item) => item.productId === product.id || item.product?.id === product.id
              )
          );
          setReviewEligibility(eligible ? 'eligible' : 'ineligible');
        })
        .catch((error) => {
          if (!cancelled) {
            setReviewEligibility('error');
            setCommentFeedback({ type: 'error', text: error.message });
          }
        });
    }

    document.body.classList.add('modal-open');
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      document.body.classList.remove('modal-open');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [product, onClose, isAuthenticated]);

  if (!product) return null;

  const favorite = isFavorite(product.id);
  const stockForSelected = Number(product.stock?.[selectedSize] ?? 0);
  const avgRating =
    comments.length > 0
      ? (
          comments.reduce((sum, c) => sum + Number(c.rating || 0), 0) /
          comments.length
        ).toFixed(1)
      : null;
  const visibleComments = showAllComments ? comments : comments.slice(0, 3);

  function handleAddToBag() {
    const ok = addToCart(product, selectedSize, { showNotification: false });
    if (ok) {
      onClose();
      openCart();
    } else {
      setStatusMessage(`Beden ${selectedSize} için sepetteki stok sınırına ulaşıldı.`);
    }
  }

  async function handleToggleFavorite() {
    if (!isAuthenticated || favBusy) return;
    setFavBusy(true);
    try {
      await toggleFavorite(product.id, product);
      setStatusMessage('');
    } catch (err) {
      setStatusMessage(err.message);
    } finally {
      setFavBusy(false);
    }
  }

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setCommentSubmitting(true);
    setCommentFeedback({ type: '', text: '' });
    try {
      const created = await addProductComment(product.id, {
        text: commentText.trim(),
        rating: Number(rating),
      });
      setComments((prev) => [created, ...prev]);
      setShowAllComments(false);
      setCommentText('');
      setRating(5);
      setCommentFeedback({ type: 'success', text: 'Yorumunuz ve puanınız kaydedildi.' });
    } catch (err) {
      setCommentFeedback({ type: 'error', text: err.message });
    } finally {
      setCommentSubmitting(false);
    }
  }

  return createPortal(
    <div className="product-modal">
      <button
        className="product-modal-backdrop"
        type="button"
        aria-label="Ürün detayını kapat"
        onClick={onClose}
      />
      <article
        className="product-modal-card product-modal-card-wide"
        role="dialog"
        aria-modal="true"
        aria-label={`${product.name} ürün detayı`}
      >
        <button
          className="product-modal-close"
          type="button"
          aria-label="Ürün detayını kapat"
          onClick={onClose}
        >
          ×
        </button>

        <div className="product-modal-image">
          <img
            src={product.imageUrl || FALLBACK_IMAGE}
            alt={`${product.name} balık abiye`}
            onError={(e) => {
              if (e.currentTarget.src !== FALLBACK_IMAGE) {
                e.currentTarget.src = FALLBACK_IMAGE;
              }
            }}
          />
        </div>

        <div className="product-modal-info">
          <p className="eyebrow modal-category">BS Collection</p>
          <div className="modal-name-row">
            <h2 className="modal-name">{product.name}</h2>
            {isAuthenticated && (
              <button
                type="button"
                className={`modal-fav-btn${favorite ? ' is-favorite' : ''}`}
                disabled={favBusy}
                onClick={handleToggleFavorite}
                aria-label={favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                aria-pressed={favorite}
              >
                {favorite ? '♥' : '♡'}
              </button>
            )}
          </div>

          <p className="modal-detail">
            {product.description || 'Özel tasarım gece elbisesi'}
          </p>
          <strong className="modal-price">{formatCurrency(product.price)}</strong>

          <div className="modal-size-picker">
            <div className="size-picker-head">
              <span>Beden seçin</span>
              <span className={`stock-hint${stockForSelected <= 0 ? ' out' : ''}`}>
                {stockForSelected > 0 ? `${stockForSelected} adet stokta` : 'Tükendi'}
              </span>
            </div>
            <div className="modal-size-options">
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

          <button
            className="button button-dark modal-add"
            type="button"
            disabled={stockForSelected <= 0}
            onClick={handleAddToBag}
          >
            {stockForSelected <= 0 ? 'Stokta yok' : 'Sepete ekle'}
          </button>

          {statusMessage && (
            <p className="modal-status" aria-live="polite">
              {statusMessage}
            </p>
          )}

          <div className="modal-comments">
            <div className="modal-comments-header">
              <p className="eyebrow">Değerlendirmeler ({comments.length})</p>
              {avgRating && (
                <span className="rating-pill">★ {avgRating} / 5</span>
              )}
            </div>

            {commentsLoading ? (
              <p className="muted-copy">Yorumlar yükleniyor...</p>
            ) : comments.length === 0 ? (
              <p className="muted-copy">Bu tasarım için henüz yorum yapılmamış.</p>
            ) : (
              <ul
                ref={commentsListRef}
                className={`comments-list${showAllComments ? ' is-expanded' : ''}`}
              >
                {visibleComments.map((c) => (
                  <li key={c.id} className="comment-item">
                    <div className="comment-head">
                      <strong>{c.author}</strong>
                      <span className="comment-stars" aria-label={`${c.rating} yıldız`}>
                        {'★'.repeat(c.rating)}
                        {'☆'.repeat(5 - c.rating)}
                      </span>
                    </div>
                    <p>{c.text}</p>
                    <small>{formatDate(c.createdAt)}</small>
                  </li>
                ))}
              </ul>
            )}

            {!commentsLoading && comments.length > 3 && (
              <button
                type="button"
                className="comments-expand"
                aria-expanded={showAllComments}
                onClick={() => {
                  setShowAllComments((expanded) => !expanded);
                  if (showAllComments) {
                    commentsListRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
              >
                {showAllComments ? 'İlk üç değerlendirmeye dön' : `Tüm değerlendirmeleri görüntüle (${comments.length})`}
              </button>
            )}

            {reviewEligibility === 'eligible' ? (
              <form className="comment-form" onSubmit={handleCommentSubmit}>
                <div className="comment-rating-row">
                  <span>Puanınız</span>
                  <div className="star-picker" role="radiogroup" aria-label="Puan seçimi">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`star-btn${star <= rating ? ' is-active' : ''}`}
                        onClick={() => setRating(star)}
                        aria-label={`${star} yıldız`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows="2"
                  maxLength={2000}
                  required
                  placeholder="Tasarım hakkındaki deneyiminizi paylaşın..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <button
                  className="button button-dark button-sm"
                  type="submit"
                  disabled={commentSubmitting}
                >
                  {commentSubmitting ? 'Gönderiliyor...' : 'Yorum gönder'}
                </button>
                {commentFeedback.text && (
                  <p className={`feedback-msg ${commentFeedback.type}`}>
                    {commentFeedback.text}
                  </p>
                )}
              </form>
            ) : reviewEligibility === 'unauthenticated' ? (
              <p className="muted-copy comment-login-hint">
                Yorum yapabilmek için{' '}
                <Link to="/login" className="inline-link" onClick={onClose}>
                  giriş yapın
                </Link>
                .
              </p>
            ) : reviewEligibility === 'ineligible' ? null : (
              reviewEligibility === 'error' ? (
                <p className="feedback-msg error" role="alert">
                  {commentFeedback.text || 'Sipariş durumu doğrulanamadı.'}
                </p>
              ) : (
                <p className="muted-copy comment-login-hint">Sipariş uygunluğu kontrol ediliyor...</p>
              )
            )}
          </div>
        </div>
      </article>
    </div>,
    document.body
  );
}
