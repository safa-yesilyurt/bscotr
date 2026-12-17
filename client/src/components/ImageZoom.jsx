import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function ImageZoom() {
  const [image, setImage] = useState(null);
  const [closing, setClosing] = useState(false);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const pointersRef = useRef(new Map());
  const gestureRef = useRef({ distance: 0, scale: 1 });
  const dragRef = useRef(null);
  const lastTapRef = useRef(0);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    const openFromImage = (event) => {
      if (event.target.closest?.('.image-zoom-overlay')) return;
      if (event.target.closest?.('a, button')) return;
      const img = event.target.closest?.('img');
      if (!img || img.closest('[data-no-image-zoom]')) return;
      setImage({ src: img.currentSrc || img.src, alt: img.alt || '' });
      setClosing(false);
      setScale(1);
      setOffset({ x: 0, y: 0 });
    };
    document.addEventListener('click', openFromImage);
    return () => document.removeEventListener('click', openFromImage);
  }, []);

  useEffect(() => () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
  }, []);

  function close() {
    if (closing) return;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setImage(null);
      setClosing(false);
      setScale(1);
      setOffset({ x: 0, y: 0 });
    }, 280);
  }

  function handleWheel(event) {
    event.preventDefault();
    const nextScale = Math.min(5, Math.max(1, scale - event.deltaY * 0.002));
    setScale(nextScale);
    if (nextScale === 1) setOffset({ x: 0, y: 0 });
  }

  function handlePointerDown(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 1) {
      dragRef.current = { x: event.clientX, y: event.clientY, offsetX: offset.x, offsetY: offset.y };
    }
    if (pointersRef.current.size === 2) {
      const [first, second] = [...pointersRef.current.values()];
      gestureRef.current = {
        distance: Math.hypot(second.x - first.x, second.y - first.y),
        scale,
      };
    }
  }

  function handlePointerMove(event) {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size === 2) {
      const [first, second] = [...pointersRef.current.values()];
      const distance = Math.hypot(second.x - first.x, second.y - first.y);
      const nextScale = Math.min(
        5,
        Math.max(1, gestureRef.current.scale * (distance / gestureRef.current.distance))
      );
      setScale(nextScale);
      if (nextScale === 1) setOffset({ x: 0, y: 0 });
      return;
    }

    if (pointersRef.current.size === 1 && scale > 1 && dragRef.current) {
      setOffset({
        x: dragRef.current.offsetX + event.clientX - dragRef.current.x,
        y: dragRef.current.offsetY + event.clientY - dragRef.current.y,
      });
    }
  }

  function handlePointerUp(event) {
    pointersRef.current.delete(event.pointerId);
    dragRef.current = null;
  }

  function handleTap(event) {
    if (event.pointerType !== 'touch') return;
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      setScale((current) => {
        if (current === 1) return 2;
        setOffset({ x: 0, y: 0 });
        return 1;
      });
    }
    lastTapRef.current = now;
  }

  if (!image) return null;

  return createPortal(
    <div
      className={`image-zoom-overlay${closing ? ' is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Resim yakınlaştırma"
      onClick={close}
    >
      <button
        className="image-zoom-close"
        type="button"
        aria-label="Yakınlaştırmayı kapat"
        onClick={(event) => {
          event.stopPropagation();
          close();
        }}
      >
        ×
      </button>
      <div className="image-zoom-stage" onWheel={handleWheel}>
        <img
          src={image.src}
          alt={image.alt}
          draggable="false"
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
          onPointerDown={(event) => {
            handlePointerDown(event);
            handleTap(event);
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onClick={(event) => event.stopPropagation()}
        />
      </div>
    </div>,
    document.body
  );
}
