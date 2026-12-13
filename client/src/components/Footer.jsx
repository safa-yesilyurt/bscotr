import { Link, useNavigate } from 'react-router-dom';
import { useSiteContent } from '../context/SiteContentContext';

export default function Footer() {
  const { content } = useSiteContent();
  const navigate = useNavigate();

  function goToHomeTop() {
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const footer = content.footer || {};
  const links = Array.isArray(footer.links) ? footer.links : [];

  return (
    <footer className="site-footer">
      <div className="site-footer-content">
        <button className="brand footer-home-button" type="button" onClick={goToHomeTop}>
          BSCO
        </button>
        <p>{footer.tagline}</p>
        <div className="footer-links">
          {links.map((item, idx) => {
            const href = (item?.href || '').trim();
            const isExternal = href.startsWith('http://') || href.startsWith('https://');
            if (!item?.label) return null;
            if (!isExternal && href.startsWith('/')) {
              return (
                <Link
                  key={`${item.label}-${idx}`}
                  to={
                    href === '/#koleksiyon' ||
                    href === '/koleksiyon' ||
                    href === '/#hikaye'
                      ? href.includes('hikaye') ? '/story' : '/collection'
                      : href === '/#iletisim'
                        ? '/contact'
                        : href
                  }
                >
                  {item.label}
                </Link>
              );
            }
            return (
              <a
                key={`${item.label}-${idx}`}
                href={href || '#'}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
              >
                {item.label}
              </a>
            );
          })}
          {footer.copyright && <span>{footer.copyright}</span>}
        </div>
      </div>
    </footer>
  );
}
