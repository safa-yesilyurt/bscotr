import { useEffect, useLayoutEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AnnouncementBar from './components/AnnouncementBar';
import CartDrawer from './components/CartDrawer';
import CartToast from './components/CartToast';
import Footer from './components/Footer';
import Header from './components/Header';
import ProtectedRoute from './components/ProtectedRoute';
import WhatsAppSupport from './components/WhatsAppSupport';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { SiteContentProvider } from './context/SiteContentContext';
import AccountPage from './pages/AccountPage';
import AdminPage from './pages/AdminPage';
import HomePage from './pages/HomePage';
import CollectionPage from './pages/CollectionPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import UnsubscribePage from './pages/UnsubscribePage';

function AppShell() {
  const location = useLocation();
  const announcementRef = useRef(null);
  const headerRef = useRef(null);

  useEffect(() => {
    function syncOffsets() {
      const announcement = announcementRef.current;
      const header = headerRef.current;
      if (!header) return;
      const announcementHeight = announcement?.getBoundingClientRect().height || 0;
      const headerHeight = header.getBoundingClientRect().height;
      document.documentElement.style.setProperty(
        '--announcement-height',
        `${announcementHeight}px`
      );
      document.documentElement.style.setProperty('--header-height', `${headerHeight}px`);
      document.documentElement.style.setProperty(
        '--cart-top',
        `${announcementHeight + headerHeight + 8}px`
      );
    }

    syncOffsets();
    window.addEventListener('resize', syncOffsets);

    let observer;
    if ('ResizeObserver' in window) {
      observer = new ResizeObserver(syncOffsets);
      if (announcementRef.current) observer.observe(announcementRef.current);
      if (headerRef.current) observer.observe(headerRef.current);
    }

    return () => {
      window.removeEventListener('resize', syncOffsets);
      if (observer) observer.disconnect();
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!window.matchMedia('(max-width: 768px)').matches) return undefined;
    const viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) return undefined;
    const originalContent = viewport.content;
    viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0';
    const timer = window.setTimeout(() => {
      viewport.content = originalContent;
    }, 50);
    return () => {
      window.clearTimeout(timer);
      viewport.content = originalContent;
    };
  }, [location.key]);

  useLayoutEffect(() => {
    const page = document.querySelector('.app-root > main');
    if (!page) return;
    page.classList.remove('page-navigation-enter');
    void page.offsetWidth;
    page.classList.add('page-navigation-enter');
  }, [location.key]);

  return (
    <div className="app-root">
      <AnnouncementBar barRef={announcementRef} />
      <Header headerRef={headerRef} />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/collection" element={<CollectionPage />} />
        <Route path="/story" element={<HomePage />} />
        <Route path="/contact" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/unsubscribe" element={<UnsubscribePage />} />
        <Route path="/giris" element={<Navigate to="/login" replace />} />
        <Route path="/kayit" element={<Navigate to="/register" replace />} />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <AccountPage />
            </ProtectedRoute>
          }
        />
        <Route path="/hesabim" element={<Navigate to={`/account${location.search}`} replace />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <CartDrawer />
      <CartToast />
      <WhatsAppSupport />
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <SiteContentProvider>
      <AuthProvider>
        <CartProvider>
          <FavoritesProvider>
            <NotificationsProvider>
              <AppShell />
            </NotificationsProvider>
          </FavoritesProvider>
        </CartProvider>
      </AuthProvider>
    </SiteContentProvider>
  );
}
