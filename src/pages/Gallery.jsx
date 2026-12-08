import { useEffect, useRef, useState } from 'react';
import Navbar from '../components/Navbar.jsx';
import ArtworkStage from '../components/ArtworkStage.jsx';
import ArtworkInfo from '../components/ArtworkInfo.jsx';
import ArtworkIndicator from '../components/ArtworkIndicator.jsx';
import ArtworkViewer from '../components/ArtworkViewer.jsx';
import EnquiryModal from '../components/EnquiryModal.jsx';
import { useGalleryNavigation } from '../hooks/useGalleryNavigation.js';
import { useResolvedImage } from '../hooks/useResolvedImage.js';
import { extractDominantColor } from '../utils/extractDominantColor.js';
import '../styles/gallery.css';

const DEFAULT_GLOW = { r: 164, g: 122, b: 73 };

export default function Gallery({ artworks = [], settings, error = null }) {
  const total = artworks.length;

  const [viewerArtwork, setViewerArtwork] = useState(null);
  const [enquiryArtwork, setEnquiryArtwork] = useState(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [glowPair, setGlowPair] = useState({
    previous: DEFAULT_GLOW,
    current: DEFAULT_GLOW,
    activeSlot: 'a',
  });

  const pageRef = useRef(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });

  const { activeIndex, goToIndex, goPrev, goNext } = useGalleryNavigation(total, {
    isDisabled: Boolean(viewerArtwork || enquiryArtwork || total === 0),
  });

  const activeArtwork = artworks[activeIndex];
  const resolvedActiveImage = useResolvedImage(activeArtwork?.image_url);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Dynamic dominant-colour ambient glow extraction & cross-fade adapted for sand-beige
  useEffect(() => {
    let cancelled = false;
    if (!resolvedActiveImage) return undefined;

    extractDominantColor(resolvedActiveImage).then((rgb) => {
      if (cancelled) return;
      setGlowPair((prev) => ({
        previous: prev.current,
        current: rgb,
        activeSlot: prev.activeSlot === 'a' ? 'b' : 'a',
      }));
    });

    return () => {
      cancelled = true;
    };
  }, [resolvedActiveImage]);

  // Subtle depth-based mouse-movement parallax (respecting prefers-reduced-motion)
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (reducedMotion || !finePointer) return undefined;

    let rafId = null;

    const tick = () => {
      const curr = pointerCurrentRef.current;
      const target = pointerTargetRef.current;
      curr.x += (target.x - curr.x) * 0.08;
      curr.y += (target.y - curr.y) * 0.08;

      el.style.setProperty('--px', curr.x.toFixed(4));
      el.style.setProperty('--py', curr.y.toFixed(4));

      if (Math.abs(target.x - curr.x) > 0.001 || Math.abs(target.y - curr.y) > 0.001) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleMouseMove = (event) => {
      const nx = (event.clientX / window.innerWidth - 0.5) * 2;
      const ny = (event.clientY / window.innerHeight - 0.5) * 2;
      pointerTargetRef.current = { x: nx, y: ny };
      scheduleTick();
    };

    const handleMouseLeave = () => {
      pointerTargetRef.current = { x: 0, y: 0 };
      scheduleTick();
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const currentNum = String(activeIndex + 1).padStart(2, '0');
  const totalNum = String(total).padStart(2, '0');

  const glowColorA =
    glowPair.activeSlot === 'a' ? glowPair.current : glowPair.previous;
  const glowColorB =
    glowPair.activeSlot === 'b' ? glowPair.current : glowPair.previous;

  const makeGlowStyle = ({ r, g, b }) => ({
    background: `radial-gradient(ellipse 50% 60% at 60% 46%, rgba(${r}, ${g}, ${b}, 0.16) 0%, rgba(${r}, ${g}, ${b}, 0.05) 46%, rgba(232, 213, 187, 0) 76%)`,
  });

  return (
    <div ref={pageRef} className="gallery-page">
      <div className="gallery-atmosphere" aria-hidden="true">
        <div
          className={`gallery-atmosphere__glow${
            glowPair.activeSlot === 'a' ? ' is-visible' : ''
          }`}
          style={makeGlowStyle(glowColorA)}
        />
        <div
          className={`gallery-atmosphere__glow${
            glowPair.activeSlot === 'b' ? ' is-visible' : ''
          }`}
          style={makeGlowStyle(glowColorB)}
        />
        <div className="gallery-atmosphere__spotlight" />
        <div className="gallery-atmosphere__vignette" />
        <div className="gallery-atmosphere__grain" />
      </div>

      <Navbar />

      <main className="gallery-main">
        {total === 0 ? (
          <div className="gallery-empty">
            <h1 className="gallery-empty__title">
              {error ? 'Exhibition Unavailable' : 'Exhibition Resting'}
            </h1>
            <p className="gallery-empty__copy">
              {error
                ? `Could not load artworks from Supabase (${error}).`
                : 'No artworks are currently published in the public gallery. Publish works from the studio dashboard to display them here.'}
            </p>
          </div>
        ) : (
          <>
            <ArtworkIndicator
              artworks={artworks}
              activeIndex={activeIndex}
              onSelectArtwork={goToIndex}
            />

            <ArtworkStage
              artworks={artworks}
              activeIndex={activeIndex}
              isMobile={isMobile}
              onSelectArtwork={goToIndex}
              onInspectArtwork={(artwork) => setViewerArtwork(artwork)}
            />

            <ArtworkInfo
              artwork={activeArtwork}
              index={activeIndex}
              settings={settings}
              onEnquire={(artwork) => setEnquiryArtwork(artwork)}
            />

            <div className="gallery-bottom">
              <p className="gallery-hint">
                Scroll, use arrows or click active frame to inspect
              </p>

              <div className="gallery-controls">
                <button
                  type="button"
                  className="gallery-nav-btn"
                  onClick={goPrev}
                  disabled={activeIndex === 0}
                  aria-label="Previous artwork"
                >
                  &larr; Prev
                </button>

                <span
                  className="gallery-counter"
                  aria-label={`Artwork ${activeIndex + 1} of ${total}`}
                >
                  {currentNum}{' '}
                  <span className="gallery-counter__total">/ {totalNum}</span>
                </span>

                <button
                  type="button"
                  className="gallery-nav-btn"
                  onClick={goNext}
                  disabled={activeIndex === total - 1}
                  aria-label="Next artwork"
                >
                  Next &rarr;
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {viewerArtwork && (
        <ArtworkViewer
          artwork={viewerArtwork}
          settings={settings}
          onClose={() => setViewerArtwork(null)}
          onEnquire={(art) => {
            setViewerArtwork(null);
            setEnquiryArtwork(art);
          }}
        />
      )}

      {enquiryArtwork && (
        <EnquiryModal
          artwork={enquiryArtwork}
          settings={settings}
          onClose={() => setEnquiryArtwork(null)}
        />
      )}
    </div>
  );
}
