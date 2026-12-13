import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { resolveMediaUrl } from '../api/client';
import { getProducts } from '../api/products';
import EditorialSections from '../components/EditorialSections';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { useCart } from '../context/CartContext';
import { useSiteContent } from '../context/SiteContentContext';
import { FALLBACK_IMAGE, HERO_IMAGE } from '../utils/format';

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [activeProduct, setActiveProduct] = useState(null);
  const { productsVersion } = useCart();
  const { content } = useSiteContent();
  const location = useLocation();
  const navigate = useNavigate();

  const hero = content.hero || {};
  const heroImageUrl = resolveMediaUrl(hero.imageUrl || HERO_IMAGE);

  useEffect(() => {
    const productId = new URLSearchParams(location.search).get('productId');
    if (location.pathname === '/' && productId) {
      navigate(`/collection${location.search}`, { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    let cancelled = false;
    getProducts()
      .then((data) => {
        if (!cancelled) setFeaturedProducts(Array.isArray(data) ? data.slice(0, 4) : []);
      })
      .finally(() => {
        if (!cancelled) setFeaturedLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productsVersion]);

  useEffect(() => {
    if (location.pathname === '/contact' && location.state?.scrollToContactForm) {
      const timer = window.setTimeout(() => {
        const target = document.querySelector('.contact-form');
        if (!target) return;
        const announcementHeight = Number.parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue('--announcement-height')
        ) || 0;
        const headerHeight = Number.parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue('--header-height')
        ) || 0;
        const targetTop = target.getBoundingClientRect().top + window.scrollY
          - announcementHeight - headerHeight - 12;
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
      }, 80);
      return () => window.clearTimeout(timer);
    }

    const sectionId =
      location.pathname === '/story'
        ? 'story'
        : location.pathname === '/contact'
          ? 'contact'
          : location.hash.replace('#', '');
    if (!sectionId) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(sectionId);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [location.hash, location.pathname]);

  return (
    <main>
      <section className="hero">
        {hero.imageUrl && (
          <link rel="preload" as="image" href={heroImageUrl} />
        )}
        <div className="hero-visual image-frame" aria-label="BSCO koleksiyon görseli">
          <img
            src={heroImageUrl}
            alt={hero.imageAlt || 'BSCO koleksiyon görseli'}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            onError={(event) => {
              if (event.currentTarget.src !== FALLBACK_IMAGE) {
                event.currentTarget.src = FALLBACK_IMAGE;
              }
            }}
          />
          <div className="hero-image-label">
            <span>
              {hero.imageLabelPrefix || 'BS COLLECTION / Look 01'}
            </span>
          </div>
          {hero.imageCredit && (
            <div className="hero-image-credit">{hero.imageCredit}</div>
          )}
        </div>
        <div className="hero-copy reveal">
          <div className="hero-kicker">
            <span>{hero.kickerNumber || '01'}</span>
            <span>{hero.kickerText || 'Yeni sezon / 2026'}</span>
          </div>
          <div className="hero-title-wrap">
            <p className="eyebrow">{hero.eyebrow}</p>
            <h1>
              {hero.titleLine1}
              <br />
              <em>{hero.titleEmphasis}</em>
            </h1>
            <p className="hero-intro">{hero.intro}</p>
          </div>
          <div className="hero-bottom">
            <div className="hero-details">
              {(Array.isArray(hero.tags) ? hero.tags : []).map((tag, i) => (
                <span key={`${tag}-${i}`}>{tag}</span>
              ))}
            </div>
            <button
              type="button"
              className="button button-dark"
              onClick={() => {
                const target =
                hero.ctaHref === '#collection' || hero.ctaHref === '/#collection'
                  ? '/collection'
                  : hero.ctaHref === '/collection'
                    ? '/collection'
                    : hero.ctaHref && hero.ctaHref.startsWith('/')
                      ? hero.ctaHref
                      : '/collection';
                navigate(target);
              }}
            >
              {hero.ctaLabel || 'Koleksiyonu gör'}
            </button>
          </div>
        </div>
      </section>

      <EditorialSections includeAfterFeatured={false} />

      <section className="featured-collection section-pad" aria-label="Öne çıkan ürünler">
        <div className="featured-heading">
          <div>
            <p className="eyebrow">Yeni koleksiyon</p>
            <h2>
              Seçkin
              <br />
              <em>tasarımlar</em>
            </h2>
          </div>
          <Link className="text-link" to="/collection">
            Tüm koleksiyonu gör
          </Link>
        </div>

        {featuredLoading ? (
          <div className="state-box">
            <p className="eyebrow">Koleksiyon yükleniyor</p>
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="product-grid featured-product-grid">
            {featuredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                onOpenDetail={setActiveProduct}
                hideDiscountBadgeOnMobile
              />
            ))}
          </div>
        ) : (
          <div className="state-box">
            <p className="eyebrow">Yakında yeni tasarımlar</p>
          </div>
        )}
      </section>

      <EditorialSections includeIntro={false} includeAtelier={false} />

      {activeProduct && (
        <ProductModal
          product={activeProduct}
          onClose={() => setActiveProduct(null)}
        />
      )}
    </main>
  );
}
