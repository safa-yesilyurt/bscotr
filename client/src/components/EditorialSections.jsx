import { Fragment } from 'react';
import { resolveMediaUrl } from '../api/client';
import { useSiteContent } from '../context/SiteContentContext';
import { ATELIER_IMAGE } from '../utils/format';
import { getWhatsAppUrl, WHATSAPP_MESSAGES } from '../utils/whatsapp';

export default function EditorialSections({
  includeAtelier = true,
  includeAfterFeatured = true,
}) {
  const { content } = useSiteContent();

  const atelier = content.atelier || {};
  const quote = content.quote || {};
  const atelierLinkHref = atelier.linkHref || getWhatsAppUrl(WHATSAPP_MESSAGES.customDesign);
  const verticalLetters = (atelier.verticalLetters || 'BSCO').split('');

  return (
    <>
      {includeAtelier && (
        <section className="atelier section-pad">
          <div className="atelier-portrait reveal">
            <img
              src={resolveMediaUrl(atelier.imageUrl || ATELIER_IMAGE)}
              alt={atelier.imageAlt || 'BSCO atelier'}
              loading="lazy"
            />
            {atelier.imageBadge && <span>{atelier.imageBadge}</span>}
          </div>
          <div className="atelier-copy reveal">
            <p className="eyebrow">{atelier.eyebrow}</p>
            <h2>
              {atelier.titleLine1}
              <br />
              <em>{atelier.titleEmphasis}</em>
            </h2>
            <p>{atelier.description}</p>
            <a className="text-link" href={atelierLinkHref} target="_blank" rel="noopener noreferrer">
              {atelier.linkLabel || 'Özel tasarım için yaz'}
            </a>
          </div>
          <div className="atelier-index">
            {verticalLetters.map((char, idx) => (
              <Fragment key={`${char}-${idx}`}>
                {char}
                {idx < verticalLetters.length - 1 && <br />}
              </Fragment>
            ))}
          </div>
        </section>
      )}

      {includeAfterFeatured && (
        <>
          <section className="quote-band">
            <div className="quote-mark">“</div>
            <blockquote>
              {quote.line1}
              <br />
              <em>{quote.emphasis}</em>
            </blockquote>
            <p>{quote.attribution}</p>
          </section>

        </>
      )}
    </>
  );
}
