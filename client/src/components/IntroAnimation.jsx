import { useEffect, useState } from 'react';

export default function IntroAnimation({ onComplete }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    document.body.classList.add('intro-open');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.matchMedia('(max-width: 900px)').matches;
    const exitDelay = reducedMotion ? 900 : isMobile ? 2600 : 3500;
    let exitAnimationTimer;
    let exitTimer;

    exitTimer = window.setTimeout(() => {
      setLeaving(true);
      exitAnimationTimer = window.setTimeout(() => {
        document.body.classList.remove('intro-open');
        onComplete();
      }, reducedMotion ? 150 : isMobile ? 600 : 900);
    }, exitDelay);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(exitAnimationTimer);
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
