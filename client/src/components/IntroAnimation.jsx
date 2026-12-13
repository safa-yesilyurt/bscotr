import { useEffect, useState } from 'react';

export default function IntroAnimation({ onComplete }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    document.body.classList.add('intro-open');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const exitDelay = reducedMotion ? 1200 : 3500;

    const exitTimer = window.setTimeout(() => {
      setLeaving(true);
      window.setTimeout(() => {
        document.body.classList.remove('intro-open');
        onComplete();
      }, reducedMotion ? 150 : 900);
    }, exitDelay);

    return () => {
      window.clearTimeout(exitTimer);
      document.body.classList.remove('intro-open');
    };
  }, [onComplete]);

  return (
    <div
      className={`intro-animation${leaving ? ' is-leaving' : ''}`}
      role="dialog"
      aria-label="Açılış animasyonu"
    >
      <div className="intro-animation-grain" aria-hidden="true" />
      <div className="intro-animation-top">
      </div>

      <div className="intro-animation-center" aria-live="polite">
        <h2>BSCO</h2>
        <p className="intro-animation-name">BS COLLECTION</p>
        <p className="intro-animation-motto">
          Geceye kendi ışığını kat.
        </p>
        <div className="intro-animation-welcome">
          <span>Açılışa özel kampanya kodu</span>
          <strong>WELCOME</strong>
        </div>
      </div>

      <div className="intro-animation-bottom" aria-hidden="true" />
    </div>
  );
}
