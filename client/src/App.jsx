import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AnnouncementBar from './components/AnnouncementBar';
import CartDrawer from './components/CartDrawer';
import CartToast from './components/CartToast';
import Footer from './components/Footer';
import Header from './components/Header';
import IntroAnimation from './components/IntroAnimation';
import ProtectedRoute from './components/ProtectedRoute';
import WhatsAppSupport from './components/WhatsAppSupport';
import { getWhatsAppUrl, WHATSAPP_MESSAGES } from './utils/whatsapp';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { SiteContentProvider } from './context/SiteContentContext';
import HomePage from './pages/HomePage';

const AccountPage = lazy(() => import('./pages/AccountPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const CollectionPage = lazy(() => import('./pages/CollectionPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage'));

function WhatsAppRedirect() {
  useEffect(() => {
    window.location.replace(getWhatsAppUrl(WHATSAPP_MESSAGES.contact));
  }, []);
  return null;
}

function AppShell() {
  const location = useLocation();
  const announcementRef = useRef(null);
  const headerRef = useRef(null);
  const initialLayoutEnteredRef = useRef(false);
  const previousPathRef = useRef(location.pathname);
  const collectionScrollYRef = useRef(0);

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  useEffect(() => {
    const routeSeo = {
      '/': {
        title: 'BS Collection | Özel Tasarım Abiye ve Balık Elbise',
        description: "BSCO ve BSCollection; BS Collection kıyafet, abiye, nişan elbisesi, gece elbisesi, özel elbise ve balık abiye koleksiyonunu keşfedin.",
      },
      '/collection': {
        title: 'BS Collection | Balık Elbise, Nişan ve Gece Elbisesi',
        description: 'BS Collection balık elbise, balık abiye, nişan elbisesi ve özel tasarım gece elbisesi koleksiyonu.',
      },
      '/about': {
        title: 'BS Collection | Hakkımızda',
        description: 'BSCO tasarım anlayışını, marka hikayesini ve sıkça sorulan soruların yanıtlarını keşfedin.',
      },
      '/register': {
        title: 'BS Collection | Üyelik',
        description: 'BSCO koleksiyonu ve kampanyalarından haberdar olmak için üye olun.',
      },
      '/login': {
        title: 'BS Collection | Giriş',
        description: 'BSCO hesabınıza giriş yapın.',
      },
    };
    const seo = routeSeo[location.pathname] || routeSeo['/'];
    document.title = seo.title;

    const setMeta = (selector, attribute, value) => {
      let meta = document.head.querySelector(selector);
      if (!meta) {
        meta = document.createElement('meta');
        document.head.appendChild(meta);
      }
      meta.setAttribute(attribute, value);
    };

    setMeta('meta[name="description"]', 'content', seo.description);
    setMeta('meta[name="robots"]', 'content', 'index, follow, max-image-preview:large');
    setMeta('meta[property="og:title"]', 'property', 'og:title');
    setMeta('meta[property="og:title"]', 'content', seo.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description');
    setMeta('meta[property="og:description"]', 'content', seo.description);
    setMeta('meta[property="og:url"]', 'property', 'og:url');
    setMeta('meta[property="og:url"]', 'content', `https://bsco.tr${location.pathname}`);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `https://bsco.tr${location.pathname === '/' ? '/' : location.pathname}`;
  }, [location.pathname]);

  useEffect(() => {
    function syncOffsets() {
      const announcement = announcementRef.current;
      const header = headerRef.current;
      if (!header) return;
      const announcementHeight = announcement?.getBoundingClientRect().height || 0;
      const headerHeight = header.getBoundingClientRect().height;
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      document.documentElement.style.setProperty('--app-viewport-height', `${viewportHeight}px`);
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
    window.visualViewport?.addEventListener('resize', syncOffsets);

    let observer;
    if ('ResizeObserver' in window) {
      observer = new ResizeObserver(syncOffsets);
      if (announcementRef.current) observer.observe(announcementRef.current);
      if (headerRef.current) observer.observe(headerRef.current);
    }

    return () => {
      window.removeEventListener('resize', syncOffsets);
      window.visualViewport?.removeEventListener('resize', syncOffsets);
      if (observer) observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (location.pathname !== '/collection') return undefined;
    const rememberScrollPosition = () => {
      collectionScrollYRef.current = window.scrollY;
    };
    rememberScrollPosition();
    window.addEventListener('scroll', rememberScrollPosition, { passive: true });
    return () => window.removeEventListener('scroll', rememberScrollPosition);
  }, [location.pathname]);

  useLayoutEffect(() => {
    const previousPath = previousPathRef.current;
    const returnedFromProduct = location.pathname === '/collection'
      && (previousPath.startsWith('/product/') || previousPath.startsWith('/urun/'));
    if (returnedFromProduct) {
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, collectionScrollYRef.current);
      document.documentElement.style.removeProperty('scroll-behavior');
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    previousPathRef.current = location.pathname;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [location.pathname]);

  useLayoutEffect(() => {
    if (!initialLayoutEnteredRef.current) {
      initialLayoutEnteredRef.current = true;
      return;
    }
    const root = document.querySelector('.app-root');
    if (!root) return undefined;
    let frameId;
    const observer = new MutationObserver(() => {
      if (animatePage()) observer.disconnect();
    });
    const animatePage = () => {
      const page = root.querySelector(':scope > main');
      if (!page) return false;
      page.classList.remove('page-navigation-enter');
      void page.offsetWidth;
      page.classList.add('page-navigation-enter');
      return true;
    };
    observer.observe(root, { childList: true });
    frameId = window.requestAnimationFrame(() => {
      if (animatePage()) observer.disconnect();
    });
    return () => {
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [location.key]);

  return (
    <div className={`app-root${location.pathname.startsWith('/product/') || location.pathname.startsWith('/urun/') ? ' product-route' : ''}`}>
      <AnnouncementBar barRef={announcementRef} />
      <Header headerRef={headerRef} />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/collection" element={<Suspense fallback={null}><CollectionPage /></Suspense>} />
        <Route path="/about" element={<Suspense fallback={null}><AboutPage /></Suspense>} />
        <Route path="/hakkimizda" element={<Navigate to="/about" replace />} />
        <Route path="/faq" element={<Navigate to="/about" replace />} />
        <Route path="/product/:slug" element={<Suspense fallback={null}><ProductPage /></Suspense>} />
        <Route path="/urun/:slug" element={<Suspense fallback={null}><ProductPage /></Suspense>} />
        <Route path="/story" element={<Navigate to="/about" replace />} />
        <Route path="/contact" element={<WhatsAppRedirect />} />
        <Route path="/login" element={<Suspense fallback={null}><LoginPage /></Suspense>} />
        <Route path="/register" element={<Suspense fallback={null}><RegisterPage /></Suspense>} />
        <Route path="/unsubscribe" element={<Suspense fallback={null}><UnsubscribePage /></Suspense>} />
        <Route path="/giris" element={<Navigate to="/login" replace />} />
        <Route path="/kayit" element={<Navigate to="/register" replace />} />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <Suspense fallback={null}><AccountPage /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="/hesabim" element={<Navigate to={`/account${location.search}`} replace />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <Suspense fallback={null}><AdminPage /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <CartDrawer />
      <CartToast />
      {!['/collection', '/account', '/admin', '/register'].includes(location.pathname)
        && !location.pathname.startsWith('/product/')
        && !location.pathname.startsWith('/urun/')
        && <WhatsAppSupport />}
      <Footer />
    </div>
  );
}

export default function App() {
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.sessionStorage.getItem('bsco-intro-seen') !== 'true';
  });

  const completeIntro = () => {
    window.sessionStorage.setItem('bsco-intro-seen', 'true');
    setShowIntro(false);
  };

  return (
    <>
      {showIntro && <IntroAnimation onComplete={completeIntro} />}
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
    </>
  );
}
