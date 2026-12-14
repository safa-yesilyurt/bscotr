import { Link, useNavigate } from 'react-router-dom';
import { useSiteContent } from '../context/SiteContentContext';
import { getWhatsAppUrl, WHATSAPP_MESSAGES } from '../utils/whatsapp';

export default function Footer() {
  const { content } = useSiteContent();
  const navigate = useNavigate();

  function goToHomeTop() {
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const footer = content.footer || {};
  const links = Array.isArray(footer.links) ? footer.links : [];
  const isInstagramLink = (item) =>
    /instagram/i.test(`${item?.label || ''} ${item?.href || ''}`);
  const isEmailLink = (item) =>
    (item?.href || '').trim().startsWith('mailto:') || (item?.label || '').includes('@');
  const instagramLinks = links.filter(isInstagramLink);
  const otherLinks = links.filter((item) => !isInstagramLink(item) && !isEmailLink(item));
  const emailLinks = links.filter(isEmailLink);

  function renderFooterLink(item, idx) {
    let href = (item?.href || '').trim();
    const isEmail = isEmailLink(item);
    if (isEmail) {
      href = getWhatsAppUrl(WHATSAPP_MESSAGES.support);
    } else if (
      href === '/contact' ||
      href.startsWith('/contact#') ||
      href === '/#iletisim' ||
      href === '#iletisim'
    ) {
      href = getWhatsAppUrl(WHATSAPP_MESSAGES.contact);
    }
    const isExternal = href.startsWith('http://') || href.startsWith('https://');
    const linkClassName = isEmail ? 'footer-email' : undefined;
    const label = isEmail ? 'WhatsApp' : item?.label;
    if (!item?.label) return null;
    if (!isExternal && href.startsWith('/')) {
      return (
        <Link
          key={`${item.label}-${idx}`}
          className={linkClassName}
          to={
            href === '/#hikaye'
              ? '/'
              : href === '/#koleksiyon' ||
                  href === '/koleksiyon' ||
                  href === '/#collection'
                ? '/collection'
                : href
          }
        >
          {label}
        </Link>
      );
    }
    return (
      <a
        key={`${item.label}-${idx}`}
        className={linkClassName}
        href={href || '#'}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
      >
        {label}
      </a>
    );
  }

  return (
    <footer className="site-footer">
      <div className="site-footer-content">
        <button className="brand footer-home-button" type="button" onClick={goToHomeTop}>
          BSCO
        </button>
        <p>{footer.tagline}</p>
        <div className="footer-links">
          {emailLinks.slice(0, 1).map(renderFooterLink)}
          {instagramLinks.map(renderFooterLink)}
          {footer.copyright && <span className="footer-copyright">{footer.copyright}</span>}
          {otherLinks.map(renderFooterLink)}
        </div>
      </div>
    </footer>
  );
}
