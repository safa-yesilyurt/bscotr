import { Link } from 'react-router-dom';
import { useSiteContent } from '../context/SiteContentContext';

export default function Footer() {
  const { content } = useSiteContent();
  const footer = content.footer || {};
  const links = Array.isArray(footer.links) ? footer.links : [];

  return (
    <footer className="site-footer">
      <div className="site-footer-content">
        <Link className="brand" to="/">
          {footer.brandName || 'BSCO'}
        </Link>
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
