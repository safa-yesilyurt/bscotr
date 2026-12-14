import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getWhatsAppMessageForPath, getWhatsAppUrl } from '../utils/whatsapp';

export default function WhatsAppSupport() {
  const [footerVisible, setFooterVisible] = useState(false);
  const [heroVisible, setHeroVisible] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const footer = document.querySelector('.site-footer');
    if (!footer) return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      setFooterVisible(entry.isIntersecting);
    });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const hero = pathname === '/' ? document.querySelector('.hero') : null;
    setHeroVisible(Boolean(hero));
    if (!hero) return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      setHeroVisible(entry.isIntersecting);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <a
      className={`whatsapp-support${footerVisible ? ' is-footer-visible' : ''}${heroVisible ? ' is-hero-visible' : ''}`}
      href={getWhatsAppUrl(getWhatsAppMessageForPath(pathname))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Destek"
    >
      <span className="whatsapp-support-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M20.4 11.7a8.4 8.4 0 0 1-12.5 7.4L3.5 20l.9-4.2a8.4 8.4 0 1 1 16-4.1Z" />
          <path d="M8.3 7.8c-.3 0-.6.2-.8.5-.3.3-.8.8-.8 2s.8 2.4 1 2.6c.1.2 1.6 2.5 4 3.4 2 .8 2.4.6 2.8.6.4-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1-.1-.1-.3-.2-.6-.4l-1.4-.7c-.2-.1-.4-.1-.6.2l-.6.8c-.2.2-.3.2-.6.1-.3-.1-1.1-.4-2-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5l.4-.5.3-.4c.1-.2 0-.3 0-.5l-.7-1.6c-.2-.4-.4-.4-.8-.4Z" />
        </svg>
      </span>
      <span className="whatsapp-support-label">WhatsApp Destek</span>
    </a>
  );
}
