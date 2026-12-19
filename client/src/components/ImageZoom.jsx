import { useEffect, useRef, useState } from 'react';

export default function ImageZoom() {
  const imageZoomStatesRef = useRef(new WeakMap());
  const touchSwipeStartRef = useRef(null);
  const [activeImage, setActiveImage] = useState(null);

  useEffect(() => {
    const zoomedImages = new Set();
    const overlayPointers = new Map();
    const productPointers = new Map();
    let suppressProductImageClick = false;

    const openImage = (image) => {
      if (!image || image.closest('[data-no-image-zoom]')) return;
      const gallery = image.closest('.product-detail-image');
      const mainImage = gallery?.querySelector('img');
      const thumbnails = gallery?.parentElement?.querySelectorAll('.product-gallery-thumbnail img');
      const galleryImages = gallery?.dataset.galleryImages;
      const images = galleryImages
        ? JSON.parse(galleryImages).map((src) => new URL(src, window.location.href).href)
        : thumbnails?.length
          ? Array.from(thumbnails, (thumbnail) => thumbnail.currentSrc || thumbnail.src)
          : [image.currentSrc || image.src];
      const currentSrc = mainImage?.currentSrc || mainImage?.src || image.currentSrc || image.src;
      const imageIndex = Math.max(0, images.indexOf(new URL(currentSrc, window.location.href).href));
      setActiveImage({
        images,
        index: imageIndex,
        alt: image.alt || '',
      });
    };

    const openImageOnClick = (event) => {
      if (event.button !== 0 || event.target.closest('button')) return;
      if (suppressProductImageClick) return;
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
      if (
        event.ctrlKey
        || event.metaKey
        || event.altKey
      ) {
        if (
          ['+', '=', '-', '0', 'Add', 'Subtract'].includes(event.key)
          || (event.key === '+' || event.key === '=')
        ) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
      }
      if (event.key === 'Escape') {
        zoomedImages.forEach((img) => {
          if (img.closest('.image-zoom-overlay')) resetImageZoom(img);
        });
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
      const hoveredElement = document.elementFromPoint(event.clientX, event.clientY);
      const img = hoveredElement?.closest?.('img');
      if (img?.closest('.product-detail-image')) {
        event.preventDefault();
        event.stopPropagation();
        const zoomState = imageZoomStatesRef.current.get(img) || {
          scale: 1,
          x: 0,
          y: 0,
          drag: null,
        };
        zoomState.scale = Math.min(4, Math.max(1,
          zoomState.scale * Math.exp(-event.deltaY * 0.002)));
        if (zoomState.scale === 1) {
          zoomState.x = 0;
          zoomState.y = 0;
          img.style.translate = '';
          img.style.scale = '';
          img.style.transformOrigin = '';
          img.classList.remove('image-in-place-zoom', 'image-in-place-zoomed');
          imageZoomStatesRef.current.delete(img);
          zoomedImages.delete(img);
        } else {
          const content = getImageContentBounds(img);
          const pan = clampPan(img, zoomState.scale, zoomState.x, zoomState.y);
          zoomState.x = pan.x;
          zoomState.y = pan.y;
          img.style.transformOrigin = `${content.x + content.width / 2}px ${content.y + content.height / 2}px`;
          img.style.translate = `${pan.x}px ${pan.y}px`;
          img.style.scale = String(zoomState.scale);
          img.classList.add('image-in-place-zoom', 'image-in-place-zoomed');
          imageZoomStatesRef.current.set(img, zoomState);
          zoomedImages.add(img);
        }
        return;
      }
      if (!img?.closest('.image-zoom-stage')) {
        if (event.ctrlKey || event.metaKey) event.preventDefault();
        return;
      }
      event.preventDefault();
      const zoomState = imageZoomStatesRef.current.get(img) || {
        scale: 1,
        x: 0,
        y: 0,
        drag: null,
      };
      zoomState.scale = Math.min(4, Math.max(1,
        zoomState.scale * Math.exp(-event.deltaY * 0.002)));
      updateOverlayZoom(img, zoomState);
    };

    const updateOverlayZoom = (img, zoomState) => {
      if (zoomState.scale <= 1) {
        img.style.translate = '';
        img.style.scale = '';
        img.style.transformOrigin = '';
        img.classList.remove('image-in-place-zoom', 'image-in-place-zoomed');
        zoomedImages.delete(img);
        const hasActivePointers = [...overlayPointers.values()].some((pointer) => pointer.img === img);
        if (zoomState.pinch || hasActivePointers) {
          imageZoomStatesRef.current.set(img, zoomState);
        } else {
          imageZoomStatesRef.current.delete(img);
        }
        return;
      }

      const pan = clampPan(img, zoomState.scale, zoomState.x, zoomState.y);
      zoomState.x = pan.x;
      zoomState.y = pan.y;
      img.style.transformOrigin = 'center center';
      img.style.translate = `${pan.x}px ${pan.y}px`;
      img.style.scale = String(zoomState.scale);
      img.classList.add('image-in-place-zoom', 'image-in-place-zoomed');
      imageZoomStatesRef.current.set(img, zoomState);
      zoomedImages.add(img);
    };

    const startOverlayZoom = (event) => {
      if (event.pointerType !== 'touch') return;
      const img = event.target.closest?.('.image-zoom-stage img');
      if (!img) return;

      const pointers = [...overlayPointers.values()].filter((pointer) => pointer.img === img);
      pointers.push({ img, x: event.clientX, y: event.clientY });
      overlayPointers.set(event.pointerId, pointers[pointers.length - 1]);
      img.setPointerCapture(event.pointerId);
      const zoomState = imageZoomStatesRef.current.get(img) || {
        scale: 1,
        x: 0,
        y: 0,
        drag: null,
      };

      if (pointers.length >= 2) {
        const [first, second] = pointers;
        zoomState.drag = null;
        zoomState.pinch = {
          startDistance: Math.hypot(second.x - first.x, second.y - first.y),
          startScale: zoomState.scale,
        };
        imageZoomStatesRef.current.set(img, zoomState);
        event.preventDefault();
      } else if (zoomState.scale > 1) {
        zoomState.drag = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          offsetX: zoomState.x,
          offsetY: zoomState.y,
        };
        imageZoomStatesRef.current.set(img, zoomState);
        event.preventDefault();
      }
    };

    const moveOverlayZoom = (event) => {
      const pointer = overlayPointers.get(event.pointerId);
      if (!pointer) return;
      const { img } = pointer;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      const pointers = [...overlayPointers.values()].filter((item) => item.img === img);
      const zoomState = imageZoomStatesRef.current.get(img);
      if (!zoomState) return;

      if (pointers.length >= 2 && zoomState.pinch) {
        const [first, second] = pointers;
        const distance = Math.hypot(second.x - first.x, second.y - first.y);
        zoomState.scale = Math.min(4, Math.max(1,
          zoomState.pinch.startScale * distance / Math.max(1, zoomState.pinch.startDistance)));
        updateOverlayZoom(img, zoomState);
        event.preventDefault();
      } else if (zoomState.scale > 1 && zoomState.drag?.pointerId === event.pointerId) {
        const pan = clampPan(
          img,
          zoomState.scale,
          zoomState.drag.offsetX + event.clientX - zoomState.drag.startX,
          zoomState.drag.offsetY + event.clientY - zoomState.drag.startY,
        );
        zoomState.x = pan.x;
        zoomState.y = pan.y;
        img.style.translate = `${pan.x}px ${pan.y}px`;
        event.preventDefault();
      }
    };

    const endOverlayZoom = (event) => {
      const pointer = overlayPointers.get(event.pointerId);
      if (!pointer) return;
      const { img } = pointer;
      overlayPointers.delete(event.pointerId);
      const remainingPointers = [...overlayPointers.values()].filter((item) => item.img === img);
      const zoomState = imageZoomStatesRef.current.get(img);
      if (!zoomState) return;

      zoomState.pinch = null;
      if (remainingPointers.length === 1 && zoomState.scale > 1) {
        const remaining = remainingPointers[0];
        const remainingPointerId = [...overlayPointers.entries()]
          .find(([, item]) => item === remaining)?.[0];
        zoomState.drag = {
          pointerId: remainingPointerId,
          startX: remaining.x,
          startY: remaining.y,
          offsetX: zoomState.x,
          offsetY: zoomState.y,
        };
      } else {
        zoomState.drag = null;
      }
      updateOverlayZoom(img, zoomState);
    };

    const resetZoomOnOutsidePress = (event) => {
      zoomedImages.forEach((img) => {
        if (!img.parentElement?.contains(event.target)) resetImageZoom(img);
      });
    };

    const resetZoomOnPageScroll = () => {
      zoomedImages.forEach(resetImageZoom);
    };

    const startProductPinch = (event) => {
      if (event.pointerType !== 'touch') return;
      const img = event.target.closest?.('.product-detail-image img');
      if (!img) return;
      const zoomState = imageZoomStatesRef.current.get(img) || {
        scale: 1,
        x: 0,
        y: 0,
        drag: null,
      };
      const pointers = [...productPointers.values()].filter((pointer) => pointer.img === img);
      pointers.push({ img, x: event.clientX, y: event.clientY });
      productPointers.set(event.pointerId, pointers[pointers.length - 1]);
      img.setPointerCapture(event.pointerId);
      if (pointers.length >= 2) {
        const [first, second] = pointers;
        zoomState.pinch = {
          startDistance: Math.hypot(second.x - first.x, second.y - first.y),
          startScale: zoomState.scale,
        };
        imageZoomStatesRef.current.set(img, zoomState);
        event.preventDefault();
      }
    };

    const moveProductPinch = (event) => {
      const pointer = productPointers.get(event.pointerId);
      if (!pointer) return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      const { img } = pointer;
      const pointers = [...productPointers.values()].filter((item) => item.img === img);
      if (pointers.length < 2) return;
      const zoomState = imageZoomStatesRef.current.get(img);
      if (!zoomState?.pinch) return;
      const [first, second] = pointers;
      const distance = Math.hypot(second.x - first.x, second.y - first.y);
      zoomState.scale = Math.min(4, Math.max(1,
        zoomState.pinch.startScale * distance / Math.max(1, zoomState.pinch.startDistance)));
      if (zoomState.scale <= 1) {
        zoomState.x = 0;
        zoomState.y = 0;
        img.style.translate = '';
        img.style.scale = '';
        img.style.transformOrigin = '';
        img.classList.remove('image-in-place-zoom', 'image-in-place-zoomed');
        imageZoomStatesRef.current.delete(img);
        zoomedImages.delete(img);
      } else {
        const content = getImageContentBounds(img);
        zoomState.x = 0;
        zoomState.y = 0;
        img.style.transformOrigin = `${content.x + content.width / 2}px ${content.y + content.height / 2}px`;
        img.style.translate = '0px 0px';
        img.style.scale = String(zoomState.scale);
        img.classList.add('image-in-place-zoom', 'image-in-place-zoomed');
        imageZoomStatesRef.current.set(img, zoomState);
        zoomedImages.add(img);
      }
      event.preventDefault();
    };

    const endProductPinch = (event) => {
      const pointer = productPointers.get(event.pointerId);
      if (!pointer) return;
      const { img } = pointer;
      productPointers.delete(event.pointerId);
      const zoomState = imageZoomStatesRef.current.get(img);
      if (zoomState) zoomState.pinch = null;
      if (zoomState?.scale === 1) imageZoomStatesRef.current.delete(img);
    };

    const startImagePan = (event) => {
      const img = event.target.closest?.('img');
      if (!img) return;
      if (img.closest('.image-zoom-stage')) {
        if (event.button !== 0) return;
      } else if (!img.closest('.product-detail-image')) {
        return;
      }
      const zoomState = imageZoomStatesRef.current.get(img);
      if (!zoomState || zoomState.scale <= 1) return;
      if (event.pointerType === 'touch' && productPointers.size >= 2) return;
      zoomState.drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        offsetX: zoomState.x,
        offsetY: zoomState.y,
      };
      suppressProductImageClick = true;
      img.setPointerCapture(event.pointerId);
      event.preventDefault();
    };

    const moveImagePan = (event) => {
      const img = event.target.closest?.('img');
      const zoomState = img && imageZoomStatesRef.current.get(img);
      const drag = zoomState?.drag;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (event.pointerType === 'touch' && productPointers.size >= 2) return;
      const pan = clampPan(
        img,
        zoomState.scale,
        drag.offsetX + event.clientX - drag.startX,
        drag.offsetY + event.clientY - drag.startY,
      );
      zoomState.x = pan.x;
      zoomState.y = pan.y;
      img.style.translate = `${pan.x}px ${pan.y}px`;
      event.preventDefault();
    };

    const endImagePan = (event) => {
      const img = event.target.closest?.('img');
      const zoomState = img && imageZoomStatesRef.current.get(img);
      if (zoomState?.drag?.pointerId === event.pointerId) zoomState.drag = null;
      window.setTimeout(() => {
        suppressProductImageClick = false;
      }, 0);
    };

    document.addEventListener('click', openImageOnClick, true);
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('wheel', zoomImageInPlace, { capture: true, passive: false });
    document.addEventListener('pointerdown', resetZoomOnOutsidePress, true);
    window.addEventListener('scroll', resetZoomOnPageScroll, { passive: true });
    document.addEventListener('pointerdown', startOverlayZoom, true);
    document.addEventListener('pointermove', moveOverlayZoom, true);
    document.addEventListener('pointerup', endOverlayZoom, true);
    document.addEventListener('pointercancel', endOverlayZoom, true);
    document.addEventListener('pointerdown', startProductPinch, true);
    document.addEventListener('pointermove', moveProductPinch, true);
    document.addEventListener('pointerup', endProductPinch, true);
    document.addEventListener('pointercancel', endProductPinch, true);
    document.addEventListener('pointerdown', startImagePan, true);
    document.addEventListener('pointermove', moveImagePan, true);
    document.addEventListener('pointerup', endImagePan, true);
    document.addEventListener('pointercancel', endImagePan, true);
    const preventSafariGestureZoom = (event) => {
      if (!event.target.closest?.('.image-zoom-overlay')) {
        event.preventDefault();
      }
    };
    document.addEventListener('gesturestart', preventSafariGestureZoom, { passive: false });
    document.addEventListener('gesturechange', preventSafariGestureZoom, { passive: false });
    document.addEventListener('gestureend', preventSafariGestureZoom, { passive: false });
    return () => {
      document.removeEventListener('click', openImageOnClick, true);
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('wheel', zoomImageInPlace, true);
      document.removeEventListener('pointerdown', resetZoomOnOutsidePress, true);
      window.removeEventListener('scroll', resetZoomOnPageScroll);
      document.removeEventListener('pointerdown', startOverlayZoom, true);
      document.removeEventListener('pointermove', moveOverlayZoom, true);
      document.removeEventListener('pointerup', endOverlayZoom, true);
      document.removeEventListener('pointercancel', endOverlayZoom, true);
      document.removeEventListener('pointerdown', startProductPinch, true);
      document.removeEventListener('pointermove', moveProductPinch, true);
      document.removeEventListener('pointerup', endProductPinch, true);
      document.removeEventListener('pointercancel', endProductPinch, true);
      document.removeEventListener('pointerdown', startImagePan, true);
      document.removeEventListener('pointermove', moveImagePan, true);
      document.removeEventListener('pointerup', endImagePan, true);
      document.removeEventListener('pointercancel', endImagePan, true);
      document.removeEventListener('gesturestart', preventSafariGestureZoom, true);
      document.removeEventListener('gesturechange', preventSafariGestureZoom, true);
      document.removeEventListener('gestureend', preventSafariGestureZoom, true);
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
          onTouchStart={(event) => {
            if (event.touches.length !== 1 || !event.target.closest('img')) {
              touchSwipeStartRef.current = null;
              return;
            }
            const image = event.target.closest('img');
            const zoomState = imageZoomStatesRef.current.get(image);
            if (zoomState?.scale > 1) {
              touchSwipeStartRef.current = null;
              return;
            }
            touchSwipeStartRef.current = {
              x: event.touches[0].clientX,
              y: event.touches[0].clientY,
            };
          }}
          onTouchMove={(event) => {
            if (event.touches.length !== 1) touchSwipeStartRef.current = null;
          }}
          onTouchEnd={(event) => {
            const start = touchSwipeStartRef.current;
            touchSwipeStartRef.current = null;
            const image = event.target.closest('img');
            const zoomState = image && imageZoomStatesRef.current.get(image);
            const touch = event.changedTouches[0];
            if (!start || !touch || zoomState?.scale > 1) return;
            const deltaX = touch.clientX - start.x;
            const deltaY = touch.clientY - start.y;
            if (Math.abs(deltaX) < 40 || Math.abs(deltaX) < Math.abs(deltaY)) return;
            changeImage(deltaX < 0 ? 'next' : 'previous');
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setActiveImage(null);
            } else {
              event.stopPropagation();
            }
          }}
        >
          <img
            key={`${activeImage.index}-${activeImage.images[activeImage.index]}`}
            src={activeImage.images[activeImage.index]}
            alt={activeImage.alt}
          />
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
