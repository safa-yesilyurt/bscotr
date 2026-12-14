import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  deleteAdminComment,
  deleteAdminMessage,
  getAdminComments,
  getAdminMessages,
  setAdminMessageRead,
  replyAdminMessage,
} from '../../api/admin';
import { formatDate } from '../../utils/format';

export default function AdminModerationTab({
  onDataChanged,
  focusSection,
}) {
  const [searchParams] = useSearchParams();
  const [comments, setComments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [activeSection, setActiveSection] = useState('messages');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [commentsData, messagesData] = await Promise.all([
        getAdminComments(),
        getAdminMessages(),
      ]);
      setComments(Array.isArray(commentsData) ? commentsData : []);
      setMessages(Array.isArray(messagesData) ? messagesData : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (focusSection === 'messages' || focusSection === 'comments') {
      setActiveSection(focusSection);
    }
  }, [focusSection]);

  useEffect(() => {
    const messageId = searchParams.get('messageId');
    const reviewId = searchParams.get('reviewId');
    const targetId = activeSection === 'messages' ? messageId : reviewId;
    if (loading || !targetId) return;
    window.requestAnimationFrame(() => {
      const target = document.getElementById(
        `${activeSection === 'messages' ? 'admin-message' : 'admin-review'}-${targetId}`
      );
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.remove('notification-target-enter');
      void target.offsetWidth;
      target.classList.add('notification-target-enter');
    });
  }, [activeSection, comments, loading, messages, searchParams]);

  async function handleDeleteComment(comment) {
    if (!window.confirm(`${comment.author} adlı kullanıcının yorumunu silmek istediğinize emin misiniz?`)) {
      return;
    }
    setFeedback({ type: '', text: '' });
    try {
      await deleteAdminComment(comment.id);
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
      setFeedback({ type: 'success', text: 'Yorum silindi.' });
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleToggleRead(msg) {
    setFeedback({ type: '', text: '' });
    try {
      const updated = await setAdminMessageRead(msg.id, !msg.read);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? updated : m)));
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleReplyMessage(msg) {
    if (!replyText.trim()) {
      setFeedback({ type: 'error', text: 'Yanıt mesajı boş olamaz.' });
      return;
    }
    try {
      const updated = await replyAdminMessage(msg.id, replyText.trim());
      setMessages((prev) => prev.map((item) => item.id === msg.id ? updated : item));
      setReplyingId(null);
      setReplyText('');
      setFeedback({ type: 'success', text: 'Yanıt gönderildi.' });
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleDeleteMessage(msg) {
    if (!window.confirm(`${msg.name} adlı kişinin mesajını silmek istediğinize emin misiniz?`)) {
      return;
    }
    setFeedback({ type: '', text: '' });
    try {
      await deleteAdminMessage(msg.id);
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      setFeedback({ type: 'success', text: 'İletişim mesajı silindi.' });
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  if (loading) {
    return (
      <section className="dashboard-section">
        <div className="state-box">
          <p className="muted-copy">Yorumlar ve mesajlar yükleniyor...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="dashboard-section admin-moderation">
      <header className="moderation-page-head">
        <div>
          <p className="eyebrow">Müşteri İletişimi</p>
          <h2>Yorumlar &amp; Mesajlar</h2>
          <p className="muted-copy">Müşteri mesajlarını yanıtlayın, ürün yorumlarını inceleyin.</p>
        </div>
        <button type="button" className="button button-outline" onClick={loadAll}>
          Yenile
        </button>
      </header>
      {feedback.text && (
        <p className={`feedback-banner ${feedback.type}`}>
          {feedback.text}
        </p>
      )}
      {error && (
        <div className="state-box state-box-error">
          <p>{error}</p>
        </div>
      )}

      <div className="moderation-switcher" role="tablist" aria-label="İçerik türü">
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'messages'}
          className={`moderation-switch${activeSection === 'messages' ? ' is-active' : ''}`}
          onClick={() => setActiveSection('messages')}
        >
          <span>Mesajlar</span><b>{messages.length}</b>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'comments'}
          className={`moderation-switch${activeSection === 'comments' ? ' is-active' : ''}`}
          onClick={() => setActiveSection('comments')}
        >
          <span>Ürün yorumları</span><b>{comments.length}</b>
        </button>
      </div>

      <div key={activeSection} className="admin-subpanel-transition">
      {activeSection === 'messages' ? (
        messages.length === 0 ? (
          <div className="moderation-empty">
            <span className="moderation-empty-icon" aria-hidden="true">✉</span>
            <strong>Yeni mesaj yok</strong>
            <p className="muted-copy">Daha önce gönderilen müşteri iletişim mesajları burada görünür.</p>
          </div>
        ) : (
          <div className="moderation-list">
            {messages.map((msg) => (
              <article
                key={msg.id}
                id={`admin-message-${msg.id}`}
                className={`moderation-card message-card${msg.read ? '' : ' is-unread'}`}
              >
                <header className="moderation-card-head">
                  <div className="moderation-person">
                    <span className="moderation-avatar" aria-hidden="true">
                      {(msg.name || '?').trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="moderation-person-info">
                      <strong>{msg.name}</strong>
                      <a href={`mailto:${msg.email}`}>{msg.email}</a>
                    </div>
                  </div>
                  <div className="moderation-card-status">
                    {!msg.read && <span className="moderation-new-dot" />}
                    <span className={`moderation-status${msg.read ? '' : ' is-new'}`}>
                      {msg.read ? 'Okundu' : 'Yeni mesaj'}
                    </span>
                    <small>{formatDate(msg.createdAt)}</small>
                  </div>
                </header>
                <div className="moderation-message-content">
                  <span className="moderation-field-label">Müşteri mesajı</span>
                  <p>{msg.message}</p>
                </div>
                {msg.reply && replyingId !== msg.id && (
                  <div className="moderation-reply-preview">
                    <span className="moderation-field-label">Gönderilen yanıt</span>
                    <p>{msg.reply}</p>
                  </div>
                )}
                {replyingId === msg.id && (
                  <div className="support-reply-box">
                    <label htmlFor={`reply-${msg.id}`}>{msg.reply ? 'Yanıtı düzenle' : 'Yanıtınız'}</label>
                    <textarea
                      id={`reply-${msg.id}`}
                      rows="3"
                      maxLength={4000}
                      value={replyText}
                      onChange={(event) => setReplyText(event.target.value)}
                      placeholder="Müşteriye yanıt yazın..."
                    />
                    <div className="moderation-reply-actions">
                      <button type="button" className="button button-dark support-reply-send" onClick={() => handleReplyMessage(msg)}>
                        {msg.reply ? 'Yanıtı güncelle' : 'Yanıtı gönder'}
                      </button>
                      <button type="button" className="button button-outline" onClick={() => setReplyingId(null)}>
                        Vazgeç
                      </button>
                    </div>
                  </div>
                )}
                <footer className="moderation-card-foot">
                  <div className="moderation-card-actions">
                    <button
                      type="button"
                      className="moderation-action-primary"
                      onClick={() => {
                        setReplyingId(msg.id);
                        setReplyText(msg.reply || '');
                      }}
                    >
                      {msg.reply ? 'Yanıtı düzenle' : 'Yanıtla'}
                    </button>
                    <button
                      type="button"
                      className="moderation-action"
                      onClick={() => handleToggleRead(msg)}
                    >
                      {msg.read ? 'Okunmadı İşaretle' : 'Okundu İşaretle'}
                    </button>
                    <button
                      type="button"
                      className="moderation-action is-danger"
                      onClick={() => handleDeleteMessage(msg)}
                    >
                      Sil
                    </button>
                  </div>
                </footer>
              </article>
            ))}
          </div>
        )
      ) : comments.length === 0 ? (
        <div className="moderation-empty">
          <span className="moderation-empty-icon" aria-hidden="true">☆</span>
          <strong>Henüz ürün yorumu yok</strong>
          <p className="muted-copy">Müşterilerin ürün değerlendirmeleri burada görünür.</p>
        </div>
        ) : (
          <div className="moderation-list">
            {comments.map((c) => (
              <article key={c.id} id={`admin-review-${c.id}`} className="moderation-card review-card">
                <header className="moderation-card-head">
                  <div className="moderation-product-info">
                    <span className="moderation-field-label">Ürün</span>
                    <strong>{c.productName}</strong>
                  </div>
                  <div className="moderation-card-status">
                    <span className="moderation-rating" aria-label={`${c.rating || 5} yıldız`}>
                      {'★'.repeat(c.rating || 5)}<span>{'★'.repeat(5 - (c.rating || 5))}</span>
                    </span>
                    <small>{formatDate(c.createdAt)}</small>
                  </div>
                </header>
                <div className="moderation-message-content">
                  <p>{c.text}</p>
                </div>
                <footer className="moderation-card-foot">
                  <div className="moderation-review-author">
                    <strong>{c.author}</strong>
                  </div>
                  <button
                    type="button"
                    className="moderation-action is-danger"
                    onClick={() => handleDeleteComment(c)}
                  >
                    Yorumu sil
                  </button>
                </footer>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
