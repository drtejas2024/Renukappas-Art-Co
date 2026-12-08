import { useCallback, useEffect, useRef, useState } from 'react';
import { useResolvedImage } from '../hooks/useResolvedImage.js';

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.45;

export default function ArtworkViewer({ artwork, settings, onClose, onEnquire }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef(null);
  const dragStartRef = useRef(null);
  const pinchStartRef = useRef(null);
  const resolvedImageUrl = useResolvedImage(artwork?.image_url);
  const enquireLabel = settings?.enquiry_button_text?.trim() || 'Enquire';

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const applyZoom = useCallback((nextZoom) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    if (clamped <= 1) {
      setPan({ x: 0, y: 0 });
    }
  }, []);

  const zoomIn = useCallback(() => {
    setZoom((z) => {
      const next = Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2)));
      return next;
    });
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((z) => {
      const next = Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2)));
      if (next <= 1) {
        setPan({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    resetView();
  }, [artwork?.id, resetView]);

  // Keyboard controls: Escape, +, -, 0
  useEffect(() => {
    if (!artwork) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        zoomIn();
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        zoomOut();
      } else if (event.key === '0') {
        event.preventDefault();
        resetView();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [artwork, onClose, zoomIn, zoomOut, resetView]);

  // Mouse wheel zoom inside viewer
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !artwork) return;

    const handleWheel = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const delta = event.deltaY < 0 ? 0.25 : -0.25;
      setZoom((prev) => {
        const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev + delta).toFixed(2))));
        if (next <= 1) {
          setPan({ x: 0, y: 0 });
        }
        return next;
      });
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [artwork]);

  if (!artwork) return null;

  const handlePointerDown = (event) => {
    if (zoom <= 1 || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: event.clientX - pan.x,
      y: event.clientY - pan.y,
    };
  };

  const handlePointerMove = (event) => {
    if (!isDragging || !dragStartRef.current) return;
    setPan({
      x: event.clientX - dragStartRef.current.x,
      y: event.clientY - dragStartRef.current.y,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleTouchStart = (event) => {
    if (event.touches.length === 2) {
      const [a, b] = event.touches;
      pinchStartRef.current = {
        dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        zoom,
      };
    } else if (event.touches.length === 1 && zoom > 1) {
      const t = event.touches[0];
      dragStartRef.current = { x: t.clientX - pan.x, y: t.clientY - pan.y };
      setIsDragging(true);
    }
  };

  const handleTouchMove = (event) => {
    if (event.touches.length === 2 && pinchStartRef.current) {
      event.preventDefault();
      const [a, b] = event.touches;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const scaleFactor = dist / pinchStartRef.current.dist;
      applyZoom(pinchStartRef.current.zoom * scaleFactor);
    } else if (event.touches.length === 1 && isDragging && dragStartRef.current) {
      event.preventDefault();
      const t = event.touches[0];
      setPan({
        x: t.clientX - dragStartRef.current.x,
        y: t.clientY - dragStartRef.current.y,
      });
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
    dragStartRef.current = null;
    setIsDragging(false);
  };

  return (
    <div
      className="viewer-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Full-screen view of ${artwork.title}`}
    >
      <header className="viewer-bar">
        <div className="viewer-bar__title-group">
          <h2 className="viewer-bar__title">{artwork.title}</h2>
          <p className="viewer-bar__meta">
            {[artwork.year, artwork.medium, artwork.size].filter(Boolean).join(' · ')}
          </p>
        </div>

        <div className="viewer-bar__controls">
          <button
            type="button"
            className="viewer-btn"
            onClick={zoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
          >
            &minus;
          </button>
          <span className="viewer-zoom-readout" aria-live="polite">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className="viewer-btn"
            onClick={zoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            type="button"
            className="viewer-btn"
            onClick={resetView}
            disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
          >
            Reset
          </button>
          {onEnquire && (
            <button
              type="button"
              className="viewer-btn viewer-btn--accent"
              onClick={() => onEnquire(artwork)}
            >
              {enquireLabel}
            </button>
          )}
          <button
            type="button"
            className="viewer-btn viewer-btn--close"
            onClick={onClose}
            aria-label="Close full-screen viewer"
          >
            Close &times;
          </button>
        </div>
      </header>

      <div
        ref={stageRef}
        className={`viewer-canvas${zoom > 1 ? ' is-pannable' : ''}${
          isDragging ? ' is-dragging' : ''
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onDoubleClick={() => (zoom > 1 ? resetView() : applyZoom(2))}
        onClick={(e) => {
          if (e.target === e.currentTarget && zoom === 1) {
            onClose();
          }
        }}
      >
        <img
          src={resolvedImageUrl}
          alt={`${artwork.title}${artwork.medium ? `, ${artwork.medium}` : ''}${artwork.year ? ` (${artwork.year})` : ''}`}
          className="viewer-image"
          draggable="false"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        />
      </div>

      <footer className="viewer-hint">
        Scroll or press + / &minus; to zoom &middot; Drag to pan when zoomed &middot; Esc to close
      </footer>
    </div>
  );
}
