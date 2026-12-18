import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AnnouncementBar from './components/AnnouncementBar';
import CartDrawer from './components/CartDrawer';
import CartToast from './components/CartToast';
import Footer from './components/Footer';
import Header from './components/Header';
import IntroAnimation from './components/IntroAnimation';
import ProtectedRoute from './components/ProtectedRoute';
import WhatsAppSupport from './components/WhatsAppSupport';
import ImageZoom from './components/ImageZoom';
import { getWhatsAppUrl, WHATSAPP_MESSAGES } from './utils/whatsapp';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { SiteContentProvider } from './context/SiteContentContext';
import { InitialDataProvider } from './context/InitialDataContext';
import { DEFAULT_SEO_IMAGE, NO_INDEX_ROUTES, SEO_ROUTES } from './seo';
import AboutPage from './pages/AboutPage';
import CollectionPage from './pages/CollectionPage';
import HomePage from './pages/HomePage';
import ProductPage from './pages/ProductPage';

const AccountPage = lazy(() => import('./pages/AccountPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage'));
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function WhatsAppRedirect() {
  useEffect(() => {
    window.location.replace(getWhatsAppUrl(WHATSAPP_MESSAGES.contact));
  }, []);
  return null;
}

export function AppShell() {
  const location = useLocation();
  const announcementRef = useRef(null);
  const headerRef = useRef(null);
  const initialLayoutEnteredRef = useRef(false);
  const previousPathRef = useRef(location.pathname);
  const collectionScrollYRef = useRef(0);

  useIsomorphicLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  useEffect(() => {
    if (location.pathname.startsWith('/product/')) {
      return;
    }

    const canonicalPaths = {
      '/hakkimizda': '/about',
      '/faq': '/about',
      '/story': '/about',
    };
    const canonicalPath = canonicalPaths[location.pathname] || location.pathname;
    const seo = SEO_ROUTES[canonicalPath] || (
      canonicalPath.startsWith('/product/')
        ? {
          title: 'Özel Tasarım Abiye | BS Collection',
          description: 'BS Collection özel tasarım abiye ve gece elbisesi koleksiyonundan seçkin bir tasarımı keşfedin.',
        }
        : SEO_ROUTES['/']
    );
    const shouldIndex = !NO_INDEX_ROUTES.some((path) =>
      location.pathname === path || location.pathname.startsWith(`${path}/`)
    );
    const defaultImage = DEFAULT_SEO_IMAGE;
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
    setMeta(
      'meta[name="robots"]',
      'content',
      shouldIndex ? 'index, follow, max-image-preview:large' : 'noindex, nofollow'
    );
    setMeta('meta[property="og:title"]', 'property', 'og:title');
    setMeta('meta[property="og:title"]', 'content', seo.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description');
    setMeta('meta[property="og:description"]', 'content', seo.description);
    setMeta('meta[property="og:type"]', 'property', 'og:type');
    setMeta(
      'meta[property="og:type"]',
      'content',
      canonicalPath.startsWith('/product/') ? 'product' : 'website'
    );
    setMeta('meta[property="og:url"]', 'property', 'og:url');
    setMeta('meta[property="og:url"]', 'content', `https://bsco.tr${canonicalPath}`);
    setMeta('meta[property="og:image"]', 'property', 'og:image');
    setMeta('meta[property="og:image"]', 'content', defaultImage);
    setMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt');
    setMeta('meta[property="og:image:alt"]', 'content', 'BS Collection özel tasarım abiye koleksiyonu');
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card');
    setMeta('meta[name="twitter:card"]', 'content', 'summary_large_image');
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title');
    setMeta('meta[name="twitter:title"]', 'content', seo.title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description');
    setMeta('meta[name="twitter:description"]', 'content', seo.description);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image');
    setMeta('meta[name="twitter:image"]', 'content', defaultImage);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    if (shouldIndex) {
      canonical.href = `https://bsco.tr${canonicalPath === '/' ? '/' : canonicalPath}`;
    } else {
      canonical.remove();
    }

    document.head.querySelector('[data-page-schema]')?.remove();
    if (shouldIndex && !canonicalPath.startsWith('/product/')) {
      const pageType = canonicalPath === '/about'
        ? 'AboutPage'
        : canonicalPath === '/collection'
          ? 'CollectionPage'
          : 'WebPage';
      const pageSchema = document.createElement('script');
      pageSchema.type = 'application/ld+json';
      pageSchema.dataset.pageSchema = 'true';
      pageSchema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': pageType,
        name: seo.title,
        description: seo.description,
        url: `https://bsco.tr${canonicalPath}`,
        inLanguage: 'tr-TR',
        isPartOf: { '@type': 'WebSite', name: 'BS Collection', url: 'https://bsco.tr/' },
      });
      document.head.appendChild(pageSchema);
    }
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

  useIsomorphicLayoutEffect(() => {
    const previousPath = previousPathRef.current;
    const returnedFromProduct = location.pathname === '/collection'
      && previousPath.startsWith('/product/');
    if (returnedFromProduct) {
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, collectionScrollYRef.current);
      document.documentElement.style.removeProperty('scroll-behavior');
    } else if (!location.state?.openReviews) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    previousPathRef.current = location.pathname;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [location.pathname, location.state]);

  useIsomorphicLayoutEffect(() => {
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
    <div className={`app-root${location.pathname.startsWith('/product/') ? ' product-route' : ''}`}>
      <AnnouncementBar barRef={announcementRef} />
      <Header headerRef={headerRef} />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/collection" element={<Suspense fallback={null}><CollectionPage /></Suspense>} />
        <Route path="/about" element={<Suspense fallback={null}><AboutPage /></Suspense>} />
        <Route path="/hakkimizda" element={<Navigate to="/about" replace />} />
        <Route path="/faq" element={<Navigate to="/about" replace />} />
        <Route path="/product/:slug" element={<Suspense fallback={null}><ProductPage /></Suspense>} />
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
      <ImageZoom />
      {!['/collection', '/account', '/admin', '/register'].includes(location.pathname)
        && !location.pathname.startsWith('/product/')
        && <WhatsAppSupport />}
      <Footer />
    </div>
  );
}

export function AppProviders({ children, initialData }) {
  return (
    <InitialDataProvider value={initialData}>
      <SiteContentProvider initialContent={initialData?.siteContent}>
        <AuthProvider deferBrowserAuth>
          <CartProvider deferBrowserCart>
            <FavoritesProvider>
              <NotificationsProvider>{children}</NotificationsProvider>
            </FavoritesProvider>
          </CartProvider>
        </AuthProvider>
      </SiteContentProvider>
    </InitialDataProvider>
  );
}

export default function App({ initialData } = {}) {
  const [showIntro, setShowIntro] = useState(() => {
    if (initialData?.showIntro !== undefined) return initialData.showIntro;
    if (typeof window === 'undefined') return false;
    return window.sessionStorage.getItem('bsco-intro-seen') !== 'true';
  });
  const pendingSessionNotificationsRef = useRef([]);

  useIsomorphicLayoutEffect(() => {
    if (!showIntro) {
      pendingSessionNotificationsRef.current.forEach((detail) => {
        window.dispatchEvent(new CustomEvent('bsco-live-notification', { detail }));
      });
      pendingSessionNotificationsRef.current = [];
      return undefined;
    }

    function deferSessionExpiration(event) {
      if (event.detail?.variant !== 'session-expired-toast') return;
      event.stopImmediatePropagation();
      pendingSessionNotificationsRef.current.push(event.detail);
    }

    window.addEventListener('bsco-live-notification', deferSessionExpiration, true);
    return () => {
      window.removeEventListener('bsco-live-notification', deferSessionExpiration, true);
    };
  }, [showIntro]);

  const completeIntro = () => {
    window.sessionStorage.setItem('bsco-intro-seen', 'true');
    document.cookie = 'bsco-intro-seen=true; Path=/; SameSite=Lax';
    setShowIntro(false);
  };

  return (
    <>
      {showIntro && <IntroAnimation onComplete={completeIntro} />}
      <AppProviders initialData={initialData}>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AppProviders>
    </>
  );
}
