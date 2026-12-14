import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '../api/client';
import { useSiteContent } from '../context/SiteContentContext';
import { ATELIER_IMAGE } from '../utils/format';
import { getWhatsAppUrl, WHATSAPP_MESSAGES } from '../utils/whatsapp';

export default function EditorialSections({
  includeAtelier = true,
  includeAfterFeatured = true,
}) {
  const [activeFaqIndex, setActiveFaqIndex] = useState(0);
  const { content } = useSiteContent();

  const atelier = content.atelier || {};
  const quote = content.quote || {};
  const faqItems = content.faq?.items || [];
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
            <a className="text-link" href={getWhatsAppUrl(WHATSAPP_MESSAGES.customDesign)} target="_blank" rel="noopener noreferrer">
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

          <section className="faq-section" aria-labelledby="faq-title">
              <div className="faq-heading">
                <div>
                  <p className="eyebrow">Size yardımcı olalım</p>
                  <h2 id="faq-title">Merak ettikleriniz</h2>
                </div>
                <span className="faq-heading-note">Sıkça sorulan sorular</span>
              </div>
              <div className="faq-grid">
                <div className="faq-list">
                  {faqItems.map((item, index) => (
                    <button
                      className={`faq-item${activeFaqIndex === index ? ' is-active' : ''}`}
                      key={`${item.question}-${index}`}
                      type="button"
                      aria-expanded={activeFaqIndex === index}
                      aria-controls="faq-answer-panel"
                      onClick={() => setActiveFaqIndex(index)}
                    >
                      <span className="faq-number">{String(index + 1).padStart(2, '0')}</span>
                      <span className="faq-question-text">{item.question}</span>
                      <span className="faq-toggle" aria-hidden="true"></span>
                    </button>
                  ))}
                </div>
                <div className="faq-answer-panel" id="faq-answer-panel" aria-live="polite">
                  {faqItems.map((item, index) => (
                    <div
                      className={`faq-answer-content${activeFaqIndex === index ? ' is-active' : ''}`}
                      key={`${item.question}-${index}`}
                      aria-hidden={activeFaqIndex !== index}
                    >
                      <p className="faq-answer-label">YANIT</p>
                      <h3>{item.question}</h3>
                      <p className="faq-answer-copy">{item.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
          </section>
        </>
      )}
    </>
  );
}
