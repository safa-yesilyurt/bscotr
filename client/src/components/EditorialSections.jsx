import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '../api/client';
import { submitContactMessage } from '../api/siteContent';
import { useAuth } from '../context/AuthContext';
import { useSiteContent } from '../context/SiteContentContext';
import { ATELIER_IMAGE } from '../utils/format';
import WhatsAppSupport from './WhatsAppSupport';

export default function EditorialSections({
  includeIntro = true,
  includeAtelier = true,
  includeAfterFeatured = true,
}) {
  const [contactStatus, setContactStatus] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const { isAuthenticated, user } = useAuth();
  const { content } = useSiteContent();

  const intro = content.intro || {};
  const atelier = content.atelier || {};
  const quote = content.quote || {};
  const contact = content.contact || {};
  const faqItems = content.faq?.items || [];
  const verticalLetters = (atelier.verticalLetters || 'BSCO').split('');

  useEffect(() => {
    setContactEmail(isAuthenticated ? user?.email || '' : '');
  }, [isAuthenticated, user?.email]);

  async function handleContactSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const message = String(formData.get('message') || '').trim();
    if (!name || !email || !message) {
      setContactStatus('');
      setContactError('Lütfen tüm alanları doldurun.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setContactStatus('');
      setContactError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }

    setContactSending(true);
    setContactStatus('');
    setContactError('');
    try {
      await submitContactMessage({ name, email, message });
      setContactStatus(
        contact.successMessage || 'Mesajın için teşekkürler. En kısa sürede sana döneceğiz.'
      );
      form.reset();
    } catch (err) {
      setContactError(err.message);
    } finally {
      setContactSending(false);
    }
  }

  return (
    <>
      {includeIntro && (
        <>
          <section className="intro section-pad" id="story">
            <p className="eyebrow">{intro.eyebrow}</p>
            <div className="intro-grid">
              <h2>
                {intro.titleLine1}
                <br />
                <em>{intro.titleEmphasis}</em> {intro.titleSuffix}
              </h2>
              <div className="intro-detail">
                <p>{intro.description}</p>
                <Link className="text-link" to="/collection">
                  {intro.linkLabel || 'BSCO dünyasını keşfet'}
                </Link>
              </div>
            </div>
            <div className="stat-row">
              {(Array.isArray(intro.stats) ? intro.stats : []).map((stat, idx) => (
                <div key={`${stat.number}-${idx}`}>
                  <strong>{stat.number}</strong>
                  <span>
                    {stat.line1}
                    {stat.line2 ? (
                      <>
                        <br />
                        {stat.line2}
                      </>
                    ) : null}
                  </span>
                </div>
              ))}
            </div>
          </section>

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
                <Link className="text-link" to="/contact#contact">
                  {atelier.linkLabel || 'Özel tasarım için yaz'}
                </Link>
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
        </>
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

          <section className="contact section-pad" id="contact">
            <div className="contact-copy">
              <p className="eyebrow">{contact.eyebrow}</p>
              <h2>
                {contact.titleLine1}
                <br />
                <em>{contact.titleEmphasis}</em>
              </h2>
              <p>{contact.description}</p>
            </div>
            <form className="contact-form" onSubmit={handleContactSubmit} noValidate>
              <label>
                Adın soyadın
                <input type="text" name="name" placeholder="Adını yaz" required />
              </label>
              <label>
                E-posta
                <input
                  type="email"
                  name="email"
                  placeholder="E-posta adresiniz"
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  required
                />
              </label>
              <label>
                Mesajın
                <textarea
                  name="message"
                  placeholder="Nasıl yardımcı olabiliriz?"
                  rows="3"
                  required
                ></textarea>
              </label>
              <button className="button button-dark" type="submit" disabled={contactSending}>
                {contactSending ? 'Gönderiliyor...' : contact.buttonLabel || 'Mesaj gönder'}
              </button>
              {contactStatus && (
                <p className="form-status" aria-live="polite">
                  {contactStatus}
                </p>
              )}
              {contactError && (
                <p className="feedback-msg error" aria-live="polite">
                  {contactError}
                </p>
              )}
            </form>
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
              {faqItems.map((item, index) => (
                <details className="faq-item" key={`${item.question}-${index}`}>
                  <summary className="faq-question">
                    <span className="faq-number">{String(index + 1).padStart(2, '0')}</span>
                    <h3>{item.question}</h3>
                    <span className="faq-toggle" aria-hidden="true"></span>
                  </summary>
                  <div className="faq-answer">
                    <p>{item.answer}</p>
                  </div>
                </details>
              ))}
            </div>
            <div className="faq-support-action">
              <WhatsAppSupport />
            </div>
          </section>
        </>
      )}
    </>
  );
}
