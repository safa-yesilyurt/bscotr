import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function ImageZoom() {
  const [image, setImage] = useState(null);
  const [closing, setClosing] = useState(false);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [stageSize, setStageSize] = useState(null);
  const [closePosition, setClosePosition] = useState({ top: 18, right: 18 });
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
      setStageSize(null);
    };
    document.addEventListener('click', openFromImage);
    return () => document.removeEventListener('click', openFromImage);
  }, []);

  useEffect(() => () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
  }, []);

  useEffect(() => {
    if (!stageSize) return undefined;
    const positionCloseButton = () => {
      const stage = document.querySelector('.image-zoom-stage');
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      setClosePosition({
        top: rect.top + 8,
        right: window.innerWidth - rect.right + 8,
      });
    };
    const frameId = window.requestAnimationFrame(positionCloseButton);
    window.addEventListener('resize', positionCloseButton);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', positionCloseButton);
    };
  }, [stageSize]);

  function close() {
    if (closing) return;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setImage(null);
      setClosing(false);
      setScale(1);
      setOffset({ x: 0, y: 0 });
      setStageSize(null);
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
        style={{ top: closePosition.top, right: closePosition.right }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
      <div
        className="image-zoom-stage"
        onWheel={handleWheel}
        style={stageSize ? { width: stageSize.width, height: stageSize.height } : undefined}
      >
        <img
          src={image.src}
          alt={image.alt}
          draggable="false"
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget;
            const maxWidth = Math.min(window.innerWidth * 0.92, 920);
            const maxHeight = window.innerHeight * 0.78;
            const fit = Math.min(maxWidth / naturalWidth, maxHeight / naturalHeight);
            setStageSize({
              width: Math.round(naturalWidth * fit),
              height: Math.round(naturalHeight * fit),
            });
          }}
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
