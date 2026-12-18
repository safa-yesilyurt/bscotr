import { useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '../api/client';
import { useSiteContent } from '../context/SiteContentContext';
import { HERO_IMAGE } from '../utils/format';

export default function AboutPage() {
  const [activeFaqIndex, setActiveFaqIndex] = useState(0);
  const { content } = useSiteContent();
  const hero = content.hero || {};
  const about = content.about || {};
  const faqItems = content.faq?.items || [];

  return (
    <main className="about-page">
      <section className="about-intro section-pad">
        <div className="about-intro-copy">
          <p className="eyebrow">{about.eyebrow}</p>
          <h1>{about.titleLine1} <em>{about.titleEmphasis}</em></h1>
          <p className="about-lead">{about.lead}</p>
          <p className="about-founded">{about.description}</p>
        </div>
        <div className="about-image" data-no-image-zoom>
          <img
            src={resolveMediaUrl(about.imageUrl || hero.imageUrl || HERO_IMAGE)}
            alt={about.imageAlt || 'BSCO özel tasarım abiye koleksiyonu'}
            loading="eager"
          />
          {about.imageLabelPrefix && <span>{about.imageLabelPrefix}</span>}
        </div>
      </section>

      <section className="about-faq section-pad" id="sikca-sorulan-sorular" aria-labelledby="about-faq-title">
        <header className="about-faq-heading">
          <p className="eyebrow">{about.faqEyebrow}</p>
          <h2 id="about-faq-title">{about.faqTitleLine1} <em>{about.faqTitleEmphasis}</em></h2>
          <p>{about.faqDescription}</p>
        </header>
        <div className="about-faq-layout">
          <div className="about-faq-list">
            {faqItems.map((item, index) => {
              const isActive = activeFaqIndex === index;
              return (
                <div className={`about-faq-item${isActive ? ' is-active' : ''}`} key={`${item.question}-${index}`}>
                  <button
                    className="about-faq-question"
                    type="button"
                    aria-expanded={isActive}
                    aria-controls="about-faq-answer-panel"
                    onClick={() => setActiveFaqIndex(index)}
                  >
                    <span className="about-faq-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="about-faq-question-text">{item.question}</span>
                    <span className="about-faq-toggle" aria-hidden="true"></span>
                  </button>
                </div>
              );
            })}
          </div>
          <div className="about-faq-answer-panel" id="about-faq-answer-panel" aria-live="polite">
            {faqItems.map((item, index) => (
              <div
                className={`about-faq-answer${activeFaqIndex === index ? ' is-active' : ''}`}
                key={`${item.question}-${index}`}
                aria-hidden={activeFaqIndex !== index}
              >
                <p className="about-faq-answer-label">YANIT</p>
                <p>{item.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="about-collection-link-wrap home-brand-intro-copy">
        <Link className="text-link" to="/collection">
          {about.collectionLinkLabel}
        </Link>
      </div>
    </main>
  );
}
