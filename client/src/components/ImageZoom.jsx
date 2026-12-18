import { useEffect, useRef, useState } from 'react';

export default function ImageZoom() {
  const imageZoomStatesRef = useRef(new WeakMap());
  const [activeImage, setActiveImage] = useState(null);

  useEffect(() => {
    const zoomedImages = new Set();

    const openImage = (image) => {
      if (!image || image.closest('[data-no-image-zoom]')) return;
      const gallery = image.closest('.product-detail-image');
      const mainImage = gallery?.querySelector('img');
      const thumbnails = gallery?.parentElement?.querySelectorAll('.product-gallery-thumbnail img');
      const images = thumbnails?.length
        ? Array.from(thumbnails, (thumbnail) => thumbnail.currentSrc || thumbnail.src)
        : [image.currentSrc || image.src];
      const currentSrc = mainImage?.currentSrc || mainImage?.src || image.currentSrc || image.src;
      const imageIndex = Math.max(0, images.indexOf(currentSrc));
      setActiveImage({
        images,
        index: imageIndex,
        alt: image.alt || '',
      });
    };

    const openImageOnClick = (event) => {
      if (event.button !== 0 || event.target.closest('button')) return;
      const target = event.target;
      if (target.closest('.image-zoom-overlay')) return;
      const image = target.closest('img')
        || target.closest('.product-image-open')?.parentElement?.querySelector('img')
        || target.closest('a')?.querySelector('img');
      if (!image || image.closest('[data-no-image-zoom]')) return;
      if (!image.closest('.product-detail-image')) return;
      event.preventDefault();
      event.stopPropagation();
      openImage(image);
    };

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setActiveImage(null);
      } else if (event.key === 'ArrowRight') {
        setActiveImage((current) => current && ({
          ...current,
          index: (current.index + 1) % current.images.length,
        }));
      } else if (event.key === 'ArrowLeft') {
        setActiveImage((current) => current && ({
          ...current,
          index: (current.index - 1 + current.images.length) % current.images.length,
        }));
      }
    };

    const getImageContentBounds = (img) => {
      const container = img.parentElement;
      if (!container) return null;
      const width = img.clientWidth;
      const height = img.clientHeight;
      if (!container.matches('.product-detail-image')
        || !img.naturalWidth || !img.naturalHeight
        || window.getComputedStyle(img).objectFit !== 'contain') {
        return { x: 0, y: 0, width, height };
      }

      const fitScale = Math.min(width / img.naturalWidth, height / img.naturalHeight);
      const contentWidth = img.naturalWidth * fitScale;
      const contentHeight = img.naturalHeight * fitScale;
      const position = window.getComputedStyle(img).objectPosition.split(/\s+/);
      const getOffset = (value, freeSpace, centerKeyword) => {
        if (value === 'center') return freeSpace / 2;
        if (value === 'left' || value === 'top') return 0;
        if (value === 'right' || value === 'bottom') return freeSpace;
        if (value.endsWith('%')) return (parseFloat(value) / 100) * freeSpace;
        return centerKeyword ? freeSpace / 2 : Number.parseFloat(value) || 0;
      };

      return {
        x: getOffset(position[0] || '50%', width - contentWidth, true),
        y: getOffset(position[1] || '50%', height - contentHeight, true),
        width: contentWidth,
        height: contentHeight,
      };
    };

    const clampPan = (img, scale, x, y) => {
      const container = img.parentElement;
      if (!container) return { x: 0, y: 0 };
      if (container.matches('.product-detail-image')) {
        const content = getImageContentBounds(img);
        const maxX = Math.max(0, content.width * (scale - 1) / 2);
        const maxY = Math.max(0, content.height * (scale - 1) / 2);
        return {
          x: Math.min(maxX, Math.max(-maxX, x)),
          y: Math.min(maxY, Math.max(-maxY, y)),
        };
      }
      const maxX = Math.max(0, (img.clientWidth * scale - container.clientWidth) / 2);
      const maxY = Math.max(0, (img.clientHeight * scale - container.clientHeight) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
      };
    };

    const resetImageZoom = (img) => {
      const zoomState = imageZoomStatesRef.current.get(img);
      if (!zoomState || zoomState.scale === 1) return;
      imageZoomStatesRef.current.delete(img);
      img.classList.add('image-in-place-zoom-reset');
      img.style.translate = '';
      img.style.scale = '';
      img.classList.remove('image-in-place-zoomed');
      const finishReset = (event) => {
        if (event.propertyName !== 'scale') return;
        img.removeEventListener('transitionend', finishReset);
        img.classList.remove('image-in-place-zoom-reset');
        img.style.transformOrigin = '';
      };
      img.addEventListener('transitionend', finishReset);
      zoomedImages.delete(img);
    };

    const zoomImageInPlace = (event) => {
      if (!event.ctrlKey) return;
      const hoveredElement = document.elementFromPoint(event.clientX, event.clientY);
      if (hoveredElement?.closest?.('button')) return;
      const img = hoveredElement?.closest?.('img');
      if (!img || img.closest('[data-no-image-zoom]')) return;
      event.preventDefault();
      const zoomState = imageZoomStatesRef.current.get(img) || {
        scale: 1,
        x: 0,
        y: 0,
        drag: null,
      };
      const nextScale = Math.min(4, Math.max(1, zoomState.scale * Math.exp(-event.deltaY * 0.002)));
      zoomState.scale = nextScale;
      if (nextScale === 1) {
        zoomState.x = 0;
        zoomState.y = 0;
        img.style.translate = '';
        img.style.scale = '';
        img.style.transformOrigin = '';
        img.classList.remove('image-in-place-zoomed');
      } else {
        const content = getImageContentBounds(img);
        const pan = clampPan(img, nextScale, zoomState.x, zoomState.y);
        zoomState.x = pan.x;
        zoomState.y = pan.y;
        img.style.transformOrigin = `${content.x + content.width / 2}px ${content.y + content.height / 2}px`;
        img.style.translate = `${pan.x}px ${pan.y}px`;
        img.style.scale = String(nextScale);
        img.classList.add('image-in-place-zoomed');
      }
      imageZoomStatesRef.current.set(img, zoomState);
      if (nextScale > 1) {
        zoomedImages.add(img);
        img.classList.add('image-in-place-zoom');
      } else {
        zoomedImages.delete(img);
      }
    };

    const resetZoomOnOutsidePress = (event) => {
      zoomedImages.forEach((img) => {
        if (!img.parentElement?.contains(event.target)) resetImageZoom(img);
      });
    };

    const resetZoomOnPageScroll = () => {
      zoomedImages.forEach(resetImageZoom);
    };

    const startImagePan = (event) => {
      const img = event.target.closest?.('img');
      const zoomState = img && imageZoomStatesRef.current.get(img);
      if (!zoomState || zoomState.scale <= 1 || event.button !== 0) return;
      zoomState.drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        offsetX: zoomState.x,
        offsetY: zoomState.y,
      };
      img.setPointerCapture(event.pointerId);
    };

    const moveImagePan = (event) => {
      const img = event.target.closest?.('img');
      const zoomState = img && imageZoomStatesRef.current.get(img);
      const drag = zoomState?.drag;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      const pan = clampPan(img, zoomState.scale, drag.offsetX + deltaX, drag.offsetY + deltaY);
      zoomState.x = pan.x;
      zoomState.y = pan.y;
      img.style.translate = `${zoomState.x}px ${zoomState.y}px`;
      event.preventDefault();
    };

    const endImagePan = (event) => {
      const img = event.target.closest?.('img');
      const zoomState = img && imageZoomStatesRef.current.get(img);
      if (!zoomState?.drag || zoomState.drag.pointerId !== event.pointerId) return;
      zoomState.drag = null;
      const hoveredElement = document.elementFromPoint(event.clientX, event.clientY);
      if (!hoveredElement || !img.parentElement?.contains(hoveredElement)) resetImageZoom(img);
    };

    document.addEventListener('click', openImageOnClick, true);
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('wheel', zoomImageInPlace, { capture: true, passive: false });
    document.addEventListener('pointerdown', resetZoomOnOutsidePress, true);
    window.addEventListener('scroll', resetZoomOnPageScroll, { passive: true });
    document.addEventListener('pointerdown', startImagePan, true);
    document.addEventListener('pointermove', moveImagePan, true);
    document.addEventListener('pointerup', endImagePan, true);
    document.addEventListener('pointercancel', endImagePan, true);
    return () => {
      document.removeEventListener('click', openImageOnClick, true);
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('wheel', zoomImageInPlace, true);
      document.removeEventListener('pointerdown', resetZoomOnOutsidePress, true);
      window.removeEventListener('scroll', resetZoomOnPageScroll);
      document.removeEventListener('pointerdown', startImagePan, true);
      document.removeEventListener('pointermove', moveImagePan, true);
      document.removeEventListener('pointerup', endImagePan, true);
      document.removeEventListener('pointercancel', endImagePan, true);
    };
  }, []);

  useEffect(() => {
    if (!activeImage) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [activeImage]);

  if (!activeImage) return null;
  const changeImage = (direction) => {
    setActiveImage((current) => current && ({
      ...current,
      index: direction === 'next'
        ? (current.index + 1) % current.images.length
        : (current.index - 1 + current.images.length) % current.images.length,
    }));
  };

  return (
    <div
      className="image-zoom-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Görsel önizleme"
      onClick={() => setActiveImage(null)}
    >
    <div className="image-zoom-frame">
      <button
        className="image-zoom-close"
        type="button"
        aria-label="Görseli kapat"
        onClick={() => setActiveImage(null)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
      <figure
          className="image-zoom-stage"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setActiveImage(null);
            } else {
              event.stopPropagation();
            }
          }}
        >
          <img src={activeImage.images[activeImage.index]} alt={activeImage.alt} />
        </figure>
        {activeImage.images.length > 1 && (
          <>
            <button
              className="image-zoom-arrow is-previous"
              type="button"
              aria-label="Önceki ürün görseli"
              onClick={(event) => {
                event.stopPropagation();
                changeImage('previous');
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <button
              className="image-zoom-arrow is-next"
              type="button"
              aria-label="Sonraki ürün görseli"
              onClick={(event) => {
                event.stopPropagation();
                changeImage('next');
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>
          </>
        )}
      </div>
      {activeImage.images.length > 1 && (
        <>
          <span className="image-zoom-count" aria-live="polite">
            {String(activeImage.index + 1).padStart(2, '0')}
            <i>/</i>
            {String(activeImage.images.length).padStart(2, '0')}
          </span>
        </>
      )}
    </div>
  );
}
