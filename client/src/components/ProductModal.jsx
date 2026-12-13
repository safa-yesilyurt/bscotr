import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  addProductComment,
  getMyProductComment,
  getProductComments,
  getPurchases,
  updateProductComment,
} from '../api/customer';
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
  const [statusMessage, setStatusMessage] = useState(null);
  const [comments, setComments] = useState([]);
  const [myComment, setMyComment] = useState(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [reviewEligibility, setReviewEligibility] = useState('loading');
  const [commentText, setCommentText] = useState('');
  const [rating, setRating] = useState(5);
  const [isEditingComment, setIsEditingComment] = useState(false);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentFeedback, setCommentFeedback] = useState({ type: '', text: '' });
  const [favBusy, setFavBusy] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const [expandedCommentIds, setExpandedCommentIds] = useState(() => new Set());
  const commentsListRef = useRef(null);
  const modalCommentsRef = useRef(null);
  const commentFormRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const productId = product?.id;

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const { isAuthenticated } = useAuth();
  const { addToCart, items, openCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    if (!product) return;
    setSelectedSize(getFirstAvailableSize(product.stock));
    setStatusMessage(null);
    setCommentText('');
    setRating(5);
    setIsEditingComment(false);
    setMyComment(null);
    setShowAllComments(false);
    setExpandedCommentIds(new Set());
    setCommentFeedback({ type: '', text: '' });
    setReviewEligibility(isAuthenticated ? 'loading' : 'unauthenticated');

    let cancelled = false;
    setCommentsLoading(true);
    getProductComments(productId)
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
      Promise.all([getPurchases(), getMyProductComment(productId)])
        .then(([orders, existingComment]) => {
          if (cancelled) return;
          const eligible = Array.isArray(orders) && orders.some(
            (order) =>
              order.status === 'COMPLETED' &&
              (order.items || []).some(
                (item) => item.productId === productId || item.product?.id === productId
              )
          );
          setMyComment(existingComment);
          if (existingComment) {
            setCommentText(existingComment.text);
            setRating(existingComment.rating);
          }
          setReviewEligibility(eligible ? 'eligible' : 'ineligible');
        })
        .catch((error) => {
          if (!cancelled) {
            setReviewEligibility('error');
            setCommentFeedback({
              type: 'error',
              text: 'Değerlendirme bilgisi şu anda alınamadı. Lütfen daha sonra tekrar deneyin.',
            });
          }
        });
    }

    document.body.classList.add('modal-open');
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      document.body.classList.remove('modal-open');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [productId, isAuthenticated]);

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
  const reviewCount = commentsLoading ? Number(product.reviewCount || 0) : comments.length;
  const summaryRating = comments.length > 0
    ? Number(avgRating)
    : commentsLoading ? Number(product.averageRating || 0) : 0;
  const recentComments = comments.slice(0, 3);
  const visibleComments = showAllComments
    ? comments
    : myComment && !recentComments.some((comment) => comment.id === myComment.id)
      ? [...comments.slice(0, 2), myComment]
      : recentComments;

  function handleAddToBag() {
    const alreadyAdded = items.some(
      (item) => item.productId === product.id && item.size === selectedSize
    );
    const ok = addToCart(product, selectedSize, { showNotification: false });
    if (ok) {
      onClose();
      openCart();
    } else if (alreadyAdded) {
      setStatusMessage({
        title: 'Seçtiğiniz beden sepetinizde mevcut',
        detail: `${product.name} · Beden ${selectedSize}`,
        type: 'warning',
      });
    } else {
      setStatusMessage({
        title: 'Bu beden şu anda stokta yok',
        detail: `${product.name} · Beden ${selectedSize}`,
        type: 'warning',
      });
    }
  }

  async function handleToggleFavorite() {
    if (!isAuthenticated || favBusy) return;
    setFavBusy(true);
    try {
      await toggleFavorite(product.id, product);
      setStatusMessage(null);
    } catch (err) {
      setStatusMessage({
        title: 'İşlem tamamlanamadı',
        detail: err.message,
        type: 'error',
      });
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
      const payload = {
        text: commentText.trim(),
        rating: Number(rating),
      };
      const saved = myComment
        ? await updateProductComment(product.id, payload)
        : await addProductComment(product.id, payload);
      setMyComment(saved);
      setComments((prev) => myComment
        ? prev.map((comment) => comment.id === saved.id ? saved : comment)
        : [saved, ...prev]);
      setShowAllComments(false);
      setCommentFeedback({
        type: 'success',
        text: myComment ? 'Değerlendirmeniz güncellendi.' : 'Yorumunuz ve puanınız kaydedildi.',
      });
      setIsEditingComment(false);
    } catch (err) {
      setCommentFeedback({ type: 'error', text: err.message });
    } finally {
      setCommentSubmitting(false);
    }
  }

  useEffect(() => {
    if (!isEditingComment) return;
    commentFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [isEditingComment]);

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
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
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
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
                </svg>
              </button>
            )}
          </div>
          <button
            type="button"
            className="modal-rating-summary"
            onClick={() => modalCommentsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            aria-label={`Yorumlara git: ${reviewCount} değerlendirme${summaryRating > 0 ? `, ${summaryRating.toFixed(1)} puan` : ''}`}
          >
            <span className="product-rating-stars" aria-hidden="true">
              {summaryRating > 0 ? '★'.repeat(Math.round(summaryRating)) : '☆☆☆☆☆'}
            </span>
            <span>Değerlendirmeler ({reviewCount})</span>
          </button>

          <p className="modal-detail">
            {product.description || 'Özel tasarım gece elbisesi'}
          </p>
          <div className="modal-price">
            {product.discountPrice && Number(product.discountPrice) < Number(product.price) ? (
              <>
                <span className="product-price-original">{formatCurrency(product.price)}</span>
                <strong className="product-price-discount">{formatCurrency(product.discountPrice)}</strong>
                <small className="product-discount-badge">%{product.discountPercent} indirim</small>
              </>
            ) : <strong>{formatCurrency(product.price)}</strong>}
          </div>

          <div className="modal-size-picker">
            <div className="size-picker-head">
              <span>Beden seçin</span>
              <span className={`stock-hint${stockForSelected <= 0 ? ' out' : ''}`}>
                {stockForSelected > 0 ? 'Stokta var' : 'Stokta yok'}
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
                    onClick={() => {
                      setSelectedSize(size);
                      setStatusMessage(null);
                    }}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            <select
              className="modal-mobile-size-select"
              aria-label={`${product.name} beden seçimi`}
              value={selectedSize}
              onChange={(event) => {
                setSelectedSize(event.target.value);
                setStatusMessage(null);
              }}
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

          <button
            className="button button-dark modal-add"
            type="button"
            disabled={stockForSelected <= 0}
            onClick={handleAddToBag}
          >
            {stockForSelected <= 0 ? 'Stokta yok' : 'Sepete ekle'}
          </button>

          {statusMessage && (
            <div
              className={`modal-status is-${statusMessage.type}`}
              role="status"
              aria-live="polite"
            >
              <span className="modal-status-icon" aria-hidden="true">
                {statusMessage.type === 'error' ? '×' : '!'}
              </span>
              <span className="modal-status-copy">
                <strong>{statusMessage.title}</strong>
                <small>{statusMessage.detail}</small>
              </span>
            </div>
          )}

          <div className="modal-comments" ref={modalCommentsRef}>
            <div className="modal-comments-header">
              <p className="eyebrow">Değerlendirmeler ({reviewCount})</p>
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
                      {myComment?.id === c.id && reviewEligibility === 'eligible' && (
                        <button
                          type="button"
                          className="comment-edit-button"
                          aria-label="Değerlendirmenizi düzenle"
                          title="Düzenle"
                          onClick={() => setIsEditingComment(true)}
                        >
                          <svg viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M11.7 2.3a1.4 1.4 0 0 1 2 2L6 12l-3 .8.8-3 7.9-7.5Z" />
                            <path d="m10.6 3.4 2 2M2.8 13.2h10" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <p className={expandedCommentIds.has(c.id) ? 'is-expanded' : ''}>
                      {c.text}
                    </p>
                    {c.text.length > 120 && (
                      <button
                        type="button"
                        className="comment-read-more"
                        aria-expanded={expandedCommentIds.has(c.id)}
                        onClick={() => setExpandedCommentIds((current) => {
                          const next = new Set(current);
                          if (next.has(c.id)) next.delete(c.id);
                          else next.add(c.id);
                          return next;
                        })}
                      >
                        {expandedCommentIds.has(c.id) ? 'Daha az göster' : 'Devamını oku'}
                      </button>
                    )}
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

            {reviewEligibility === 'eligible' && (!myComment || isEditingComment) ? (
              <form ref={commentFormRef} className="comment-form" onSubmit={handleCommentSubmit}>
                {myComment && (
                  <div className="review-edit-heading">
                    <p className="eyebrow review-edit-label">Değerlendirmenizi düzenleyin</p>
                    <button
                      type="button"
                      className="comment-edit-cancel"
                      onClick={() => setIsEditingComment(false)}
                    >
                      Vazgeç
                    </button>
                  </div>
                )}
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
                  {commentSubmitting
                    ? (myComment ? 'Güncelleniyor...' : 'Gönderiliyor...')
                    : (myComment ? 'Yorumu güncelle' : 'Yorum gönder')}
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
