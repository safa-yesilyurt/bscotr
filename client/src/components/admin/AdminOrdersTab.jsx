import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAdminPurchases, updatePurchaseStatus } from '../../api/admin';
import { formatCurrency, formatDate, getPaymentMethodLabel, getStatusLabel } from '../../utils/format';

const STATUS_OPTIONS = ['WAITING_PAYMENT', 'NEW', 'PREPARING', 'SHIPPED', 'COMPLETED'];

export default function AdminOrdersTab({ onDataChanged, isActive }) {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [shippingEdit, setShippingEdit] = useState(null);
  const [completionConfirmation, setCompletionConfirmation] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const ordersLoaded = useRef(false);

  const loadOrders = useCallback(async () => {
    if (!ordersLoaded.current) setLoading(true);
    setError('');
    try {
      const data = await getAdminPurchases();
      setOrders(Array.isArray(data) ? data : []);
      ordersLoaded.current = true;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isActive) return;
    loadOrders();
  }, [isActive, loadOrders]);

  useEffect(() => {
    const orderId = searchParams.get('orderId');
    if (!isActive || !orderId || loading) return;
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`admin-order-${orderId}`);
      if (!target) return;
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      target.classList.remove('notification-target-enter');
      void target.offsetWidth;
      target.classList.add('notification-target-enter');
    });
  }, [isActive, loading, orders, searchParams]);

  async function persistStatusChange(orderId, newStatus) {
    setUpdatingId(orderId);
    setFeedback({ type: '', text: '' });
    try {
      const updated = await updatePurchaseStatus(orderId, newStatus);
      setOrders((prev) => prev.map((order) => (order.id === orderId ? updated : order)));
      setFeedback({
        type: 'success',
        text: newStatus === 'COMPLETED'
          ? 'Sipariş tamamlandı. Müşteriye bildirim gönderildi ve ürün için değerlendirme yapabilir.'
          : `Sipariş #${String(orderId).slice(0, 8)} durumu güncellendi.`,
      });
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleStatusChange(orderId, newStatus) {
    if (newStatus === 'SHIPPED') {
      setShippingEdit({ orderId, trackingCode: '' });
      setFeedback({ type: '', text: '' });
      return;
    }
    if (newStatus === 'COMPLETED') {
      setCompletionConfirmation(orderId);
      return;
    }
    await persistStatusChange(orderId, newStatus);
  }

  async function confirmCompletion() {
    if (!completionConfirmation) return;
    const orderId = completionConfirmation;
    setCompletionConfirmation(null);
    await persistStatusChange(orderId, 'COMPLETED');
  }

  async function saveShipping(orderId) {
    const trackingCode = shippingEdit?.trackingCode.trim();
    if (!trackingCode) {
      setFeedback({ type: 'error', text: 'Kargoya vermek için kargo kodu girin.' });
      return;
    }
    setUpdatingId(orderId);
    setFeedback({ type: '', text: '' });
    try {
      const updated = await updatePurchaseStatus(orderId, 'SHIPPED', trackingCode);
      setOrders((prev) => prev.map((order) => (order.id === orderId ? updated : order)));
      setShippingEdit(null);
      setFeedback({ type: 'success', text: `Sipariş #${String(orderId).slice(0, 8)} kargoya verildi.` });
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section
      className={`dashboard-section${isActive ? ' dashboard-tab-enter' : ''}`}
      hidden={!isActive}
    >
      {feedback.text && (
        <p className={`feedback-banner ${feedback.type}`}>{feedback.text}</p>
      )}
      {error && (
        <div className="state-box state-box-error" style={{ marginBottom: 24 }}>
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="state-box">
          <p className="muted-copy">Siparişler yükleniyor...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="state-box">
          <p className="muted-copy">Henüz kayıtlı sipariş bulunmuyor.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article key={order.id} id={`admin-order-${order.id}`} className="order-card">
              <div className="order-card-head">
                <div>
                  <p className="eyebrow">
                    Sipariş #{String(order.id).slice(0, 8)} · {formatDate(order.createdAt)}
                  </p>
                  <div className="admin-order-customer">
                    <strong>{order.customerEmail}</strong>
                    {order.guestOrder && <span className="guest-order-badge">Misafir siparişi</span>}
                  </div>
                  <p className="muted-copy">
                    Ödeme: {getPaymentMethodLabel(order.paymentMethod)}
                    {Number(order.bankTransferDiscountAmount ?? (order.couponCode ? 0 : order.discountAmount)) > 0
                      ? ` · Havale indirimi: ${formatCurrency(order.bankTransferDiscountAmount ?? order.discountAmount)}`
                      : ''}
                    {Number(order.couponDiscountAmount) > 0
                      ? ` · Kupon${order.couponCode ? ` (${order.couponCode})` : ''}: ${formatCurrency(order.couponDiscountAmount)}`
                      : ''}
                  </p>
                </div>
                <div className="order-card-right">
                  <strong className="order-total">{formatCurrency(order.total ?? order.totalAmount)}</strong>
                  <div className="admin-status-control">
                    <span
                      className={`status-badge status-${String(order.status || '').toLowerCase()}`}
                    >
                      {getStatusLabel(order.status)}
                    </span>
                    {order.status !== 'CANCELLED' && <select
                      className="admin-select"
                      aria-label={`Sipariş #${String(order.id).slice(0, 8)} durumu`}
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {getStatusLabel(st)}
                        </option>
                      ))}
                    </select>}
                  </div>
                </div>
              </div>
              {order.status === 'SHIPPED' && (
                <div className="admin-shipping-card">
                  <div className="admin-shipping-current">
                    <div>
                      <span className="admin-shipping-label">Kargo takip kodu</span>
                      <strong>{order.trackingCode || 'Kod girilmemiş'}</strong>
                    </div>
                  </div>
                  {shippingEdit?.orderId !== order.id && (
                    <button
                      type="button"
                      className="admin-shipping-edit"
                      onClick={() =>
                        setShippingEdit({ orderId: order.id, trackingCode: order.trackingCode || '' })
                      }
                    >
                      Kodu düzenle
                    </button>
                  )}
                </div>
              )}
              {shippingEdit?.orderId === order.id && (
                <div className="admin-shipping-editor">
                  <div>
                    <strong>{order.status === 'SHIPPED' ? 'Kargo kodunu düzenle' : 'Siparişi kargoya ver'}</strong>
                    <p>Kargo takip kodunu girerek sipariş durumunu güncelleyin.</p>
                  </div>
                  <label className="admin-shipping-field">
                    <span>Kargo takip kodu</span>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Kargo takip kodu"
                      value={shippingEdit.trackingCode}
                      onChange={(event) =>
                        setShippingEdit((edit) => ({ ...edit, trackingCode: event.target.value }))
                      }
                    />
                  </label>
                  <div className="admin-shipping-actions">
                    <button
                      type="button"
                      className="button button-dark"
                      disabled={updatingId === order.id || !shippingEdit.trackingCode.trim()}
                      onClick={() => saveShipping(order.id)}
                    >
                      {updatingId === order.id ? 'Kaydediliyor...' : order.status === 'SHIPPED' ? 'Kodu kaydet' : 'Kargoya ver'}
                    </button>
                    <button type="button" className="button button-outline" onClick={() => setShippingEdit(null)}>
                      İptal
                    </button>
                  </div>
                </div>
              )}
              <div className="order-items">
                {(order.items || []).map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="order-item-row">
                    <div>
                      <strong>{item.productName}</strong>
                      <span>
                        Beden {item.size} · {item.quantity} adet
                      </span>
                    </div>
                    <strong>{formatCurrency(item.unitPrice)}</strong>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
      {completionConfirmation && (
        <div
          className="order-confirm-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCompletionConfirmation(null);
          }}
        >
          <div
            className="order-confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-completion-title"
            aria-describedby="order-completion-description"
          >
            <span className="order-confirm-icon" aria-hidden="true">✓</span>
            <p className="eyebrow">Sipariş durumu</p>
            <h2 id="order-completion-title">Siparişi tamamlandı olarak işaretle?</h2>
            <p id="order-completion-description">
              Müşteriye siparişinin tamamlandığı bildirilecek ve ürüne değerlendirme bırakabilecektir.
            </p>
            <div className="order-confirm-actions">
              <button
                type="button"
                className="button button-outline"
                onClick={() => setCompletionConfirmation(null)}
              >
                Vazgeç
              </button>
              <button
                type="button"
                className="button button-dark"
                disabled={updatingId === completionConfirmation}
                onClick={confirmCompletion}
              >
                {updatingId === completionConfirmation ? 'Kaydediliyor...' : 'Evet, tamamla'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
