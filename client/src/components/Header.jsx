import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNotifications } from '../context/NotificationsContext';
import { useSiteContent } from '../context/SiteContentContext';
import { formatDate } from '../utils/format';
import { getWhatsAppUrl, WHATSAPP_MESSAGES } from '../utils/whatsapp';

export default function Header({ headerRef }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationActionError, setNotificationActionError] = useState('');
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [toast, setToast] = useState(null);
  const notificationWrapRef = useRef(null);
  const toastTimerRef = useRef(null);
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { itemCount, toggleCart } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const { content } = useSiteContent();
  const {
    notifications,
    unreadCount,
    markRead,
    markAllRead,
  } = useNotifications();
  const unreadNotifications = notifications.filter((item) => !item.read);

  useEffect(() => {
    if (!notificationsOpen) setSelectedNotification(null);
  }, [notificationsOpen]);

  useEffect(() => {
    if (!notificationsOpen) return undefined;
    function closeOnOutsideClick(event) {
      if (!notificationWrapRef.current?.contains(event.target)) {
        setNotificationsOpen(false);
        setNotificationActionError('');
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [notificationsOpen]);

  useEffect(() => {
    function onLiveNotification(event) {
      setToast(event.detail);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, event.detail.duration || 3200);
    }
    window.addEventListener('bsco-live-notification', onLiveNotification);
    return () => {
      window.removeEventListener('bsco-live-notification', onLiveNotification);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const brandName = content.header?.brandName || 'BSCO';
  const publicNavLinks = Array.isArray(content.header?.navLinks)
    ? content.header.navLinks.filter((link) => {
      const path = String(link?.href || '').split(/[?#]/, 1)[0].replace(/\/+$/, '');
      return !['/account', '/admin'].some(
        (restrictedPath) => path === restrictedPath || path.startsWith(`${restrictedPath}/`)
      );
    })
    : [];
  const navLinks = [
    ...publicNavLinks,
    ...(isAuthenticated ? [{ label: 'Hesabım', href: '/account' }] : []),
  ];

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  function handleSectionNav(e, sectionId) {
    e.preventDefault();
    setMenuOpen(false);
    if (sectionId === 'story') {
      navigate('/');
      return;
    }
    window.open(getWhatsAppUrl(WHATSAPP_MESSAGES.contact), '_blank', 'noopener,noreferrer');
  }

  function handleTopNavigation() {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  async function handleMarkAllRead() {
    setNotificationActionError('');
    try {
      await markAllRead();
    } catch (error) {
      setNotificationActionError(error.message);
    }
  }

  function renderNavLink(item, index) {
    let href = (item?.href || '').trim();
    if (
      href === '/contact' ||
      href.startsWith('/contact#') ||
      href === '/#iletisim' ||
      href === '#iletisim'
    ) {
      href = getWhatsAppUrl(WHATSAPP_MESSAGES.contact);
    }
    if (href === '/#collection' || href === '#collection' || href === '/koleksiyon' || href === '/#koleksiyon') {
      href = '/collection';
    }
    const label = item?.label || '';
    if (!label) return null;

    if (href.startsWith('/#') || href.startsWith('#')) {
      const sectionId = href.replace(/^\/?#/, '');
      return (
        <a
          key={`${label}-${index}`}
          href={`/#${sectionId}`}
          onClick={(e) => {
            setMenuOpen(false);
            handleSectionNav(e, sectionId);
          }}
        >
          {label}
        </a>
      );
    }

    if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return (
        <a
          key={`${label}-${index}`}
          href={href}
          target={href.startsWith('http') ? '_blank' : undefined}
          rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
          onClick={() => setMenuOpen(false)}
        >
          {label}
        </a>
      );
    }

    return (
      <Link
        key={`${label}-${index}`}
        to={href || '/'}
        className={[
          location.pathname === href ? 'nav-active' : '',
          href === '/account' ? 'mobile-menu-account' : '',
          href === '/collection' ? 'mobile-menu-collection' : '',
          href === '/about' ? 'mobile-menu-about' : '',
        ].filter(Boolean).join(' ')}
        onClick={() => setMenuOpen(false)}
      >
        {label}
      </Link>
    );
  }

  return (
    <header className="site-header" id="top" ref={headerRef}>
      <Link
        className="brand"
        to="/"
        aria-label={`${brandName} ana sayfa`}
        onClick={() => {
          setMenuOpen(false);
          handleTopNavigation();
        }}
      >
        {brandName}
      </Link>

      {menuOpen && (
        <button
          className="mobile-menu-backdrop"
          type="button"
          aria-label="Menüyü kapat"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <nav
        id="mobile-primary-navigation"
        className={`main-nav${menuOpen ? ' is-open' : ''}`}
        aria-label="Ana navigasyon"
      >
        <div className="mobile-menu-heading" aria-hidden="true">
          <span>{brandName.toUpperCase()}</span>
          <small>Keşfet</small>
        </div>
        {navLinks.map(renderNavLink)}
        {isAdmin && (
          <Link
            to="/admin"
            className={location.pathname === '/admin' ? 'nav-active' : ''}
            onClick={() => {
              setMenuOpen(false);
              handleTopNavigation();
            }}
          >
            Admin
          </Link>
        )}
        {!isAuthenticated && (
          <Link
            to="/login"
            className={location.pathname === '/login' || location.pathname === '/register' ? 'nav-active' : ''}
            onClick={() => setMenuOpen(false)}
          >
            Giriş Yap
          </Link>
        )}
        <a
          className="mobile-menu-support"
          href={getWhatsAppUrl(WHATSAPP_MESSAGES.support)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setMenuOpen(false)}
        >
          Destek
        </a>
      </nav>

      <div className="header-actions">
      {isAuthenticated && (
        <Link
          to="/account"
          className={`header-account-link${location.pathname === '/account' ? ' nav-active' : ''}`}
          onClick={handleTopNavigation}
          aria-label="Hesabım"
          title="Hesabım"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 21a8 8 0 0 0-16 0" />
            <circle cx="12" cy="8" r="4" />
          </svg>
          <span>{user?.firstName ? `Hesabım (${user.firstName})` : 'Hesabım'}</span>
        </Link>
      )}
      {isAuthenticated && (
        <Link
          className="header-favorite-link"
          to="/account?tab=favorites"
          onClick={handleTopNavigation}
          aria-label="Favorilerim"
          title="Favorilerim"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" />
          </svg>
        </Link>
      )}
      {isAuthenticated && (
        <div className="notification-wrap" ref={notificationWrapRef}>
          <button
            className={`notification-trigger${unreadCount > 0 ? ' has-unread' : ''}`}
            type="button"
            aria-label={unreadCount > 0 ? 'Okunmamış bildiriminiz var' : 'Bildirimleri aç'}
            aria-expanded={notificationsOpen}
            onClick={() => {
              setSelectedNotification(null);
              setNotificationsOpen((open) => !open);
            }}
          >
            <svg className="notification-bell" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
              <path d="M10 21h4" />
            </svg>
          </button>
          {notificationsOpen && (
            <div className="notification-panel">
              <div className="notification-panel-head">
                <strong>Bildirimler</strong>
                {unreadNotifications.length > 0 && (
                  <div className="notification-panel-actions">
                    <button type="button" disabled={unreadCount === 0} onClick={handleMarkAllRead}>
                      Tümünü okundu yap
                    </button>
                  </div>
                )}
              </div>
              {notificationActionError && (
                <p className="notification-action-error" role="alert">{notificationActionError}</p>
              )}
              {selectedNotification ? (
                <div className="notification-detail">
                  <button
                    className="notification-detail-back"
                    type="button"
                    onClick={() => setSelectedNotification(null)}
                  >
                    ← Tüm bildirimler
                  </button>
                  <strong>{selectedNotification.title}</strong>
                  <p>{selectedNotification.message}</p>
                  <small>{formatDate(selectedNotification.createdAt)}</small>
                </div>
              ) : (
                <div className={`notification-list${isAdmin ? '' : ' is-customer'}`}>
                  {unreadNotifications.length === 0 ? (
                    <p className="muted-copy notification-empty">Yeni bildiriminiz yok.</p>
                  ) : unreadNotifications.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={`notification-item${item.read ? '' : ' is-unread'}`}
                      onClick={async () => {
                        if (item.link) {
                          navigate(item.link, { state: { fromNotification: true } });
                          setNotificationsOpen(false);
                        } else {
                          setSelectedNotification(item);
                        }
                        if (!item.read) {
                          try {
                            await markRead(item.id);
                          } catch (error) {
                            window.dispatchEvent(new CustomEvent('bsco-live-notification', {
                              detail: {
                                title: 'Bildirim güncellenemedi',
                                message: error.message,
                              },
                            }));
                            return;
                          }
                        }
                      }}
                    >
                      <strong>{item.title}</strong>
                      <span>{item.message}</span>
                      <small>{formatDate(item.createdAt)}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <button
        className="cart-trigger"
        type="button"
        aria-label="Sepeti aç"
        onClick={toggleCart}
      >
        <svg className="cart-trigger-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.4L22 8H6" />
          <circle cx="10" cy="21" r="1" />
          <circle cx="18" cy="21" r="1" />
        </svg>
        <span className="cart-trigger-label">Sepet</span>
        <b className="cart-count">{itemCount}</b>
      </button>
      </div>
      <button
        className="menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
        aria-expanded={menuOpen}
        aria-controls="mobile-primary-navigation"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        <span></span>
        <span></span>
      </button>
      {toast && createPortal(
        <div
          className={`notification-toast${toast.variant ? ` ${toast.variant}` : ''}`}
          role={toast.variant === 'session-expired-toast' ? 'alert' : 'status'}
        >
          {toast.variant === 'session-expired-toast' ? (
            <>
              <span className="session-expired-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10M6 10h12v10H6z" />
                  <path d="M12 14v2" />
                </svg>
              </span>
              <span className="session-expired-copy">
                <small>GÜVENLİ OTURUM</small>
                <strong>{toast.title}</strong>
                <span>{toast.message}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setToast(null);
                  navigate('/login');
                }}
              >
                Giriş yap
              </button>
            </>
          ) : (
            <>
              <strong>{toast.title}</strong>
              <span>{toast.message}</span>
            </>
          )}
        </div>,
        document.body
      )}
    </header>
  );
}
