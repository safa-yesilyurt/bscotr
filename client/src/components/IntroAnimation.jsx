import { useEffect, useState } from 'react';

export default function IntroAnimation({ onComplete }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    document.body.classList.add('intro-open');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const exitDelay = reducedMotion ? 1800 : 5200;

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

  const finishIntro = () => {
    setLeaving(true);
    window.setTimeout(() => {
      document.body.classList.remove('intro-open');
      onComplete();
    }, 900);
  };

  return (
    <div
      className={`intro-animation${leaving ? ' is-leaving' : ''}`}
      role="dialog"
      aria-label="Açılış animasyonu"
    >
      <div className="intro-animation-grain" aria-hidden="true" />
      <div className="intro-animation-top">
        <span className="intro-animation-season">Yeni Sezon / 2026</span>
      </div>

      <div className="intro-animation-center" aria-live="polite">
        <p className="intro-animation-kicker">Yeni Koleksiyon</p>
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

      <div className="intro-animation-bottom">
        <button type="button" className="intro-animation-skip" onClick={finishIntro}>
          Geç
        </button>
        <span className="intro-animation-count">Yeni Sezon / 2026</span>
      </div>
    </div>
  );
}
