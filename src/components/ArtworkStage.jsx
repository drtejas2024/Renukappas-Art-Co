import { useState } from 'react';
import { useResolvedImage } from '../hooks/useResolvedImage.js';

const ROOM_COMPOSITIONS = [
  {
    active: { x: 64, y: 47, z: 0, scale: 1, rotateY: 0, blur: 0, opacity: 1, duration: 1.05 },
    slots: [
      { x: 29, y: 31, z: -290, scale: 0.54, rotateY: 16, blur: 2.0, opacity: 0.56, duration: 1.12 },
      { x: 88, y: 33, z: -410, scale: 0.44, rotateY: -18, blur: 3.4, opacity: 0.36, duration: 1.18 },
      { x: 47, y: 44, z: -560, scale: 0.33, rotateY: 8, blur: 4.8, opacity: 0.24, duration: 1.2 },
    ],
  },
  {
    active: { x: 65, y: 46, z: 0, scale: 1, rotateY: -1.5, blur: 0, opacity: 1, duration: 1.08 },
    slots: [
      { x: 27, y: 32, z: -280, scale: 0.53, rotateY: 15, blur: 2.1, opacity: 0.56, duration: 1.02 },
      { x: 87, y: 30, z: -320, scale: 0.48, rotateY: -17, blur: 2.6, opacity: 0.46, duration: 1.15 },
      { x: 46, y: 44, z: -520, scale: 0.35, rotateY: 7, blur: 4.4, opacity: 0.26, duration: 1.18 },
    ],
  },
  {
    active: { x: 62, y: 49, z: 0, scale: 1, rotateY: 1, blur: 0, opacity: 1, duration: 1.02 },
    slots: [
      { x: 88, y: 55, z: -310, scale: 0.48, rotateY: -15, blur: 2.4, opacity: 0.48, duration: 1.12 },
      { x: 47, y: 65, z: -290, scale: 0.44, rotateY: 14, blur: 2.2, opacity: 0.5, duration: 1.08 },
      { x: 26, y: 29, z: -480, scale: 0.38, rotateY: 18, blur: 4.2, opacity: 0.28, duration: 1.18 },
    ],
  },
  {
    active: { x: 63, y: 47, z: 0, scale: 1, rotateY: -1, blur: 0, opacity: 1, duration: 1.1 },
    slots: [
      { x: 28, y: 31, z: -290, scale: 0.52, rotateY: 15, blur: 2.2, opacity: 0.52, duration: 1.06 },
      { x: 88, y: 36, z: -340, scale: 0.46, rotateY: -16, blur: 2.9, opacity: 0.42, duration: 1.14 },
      { x: 46, y: 41, z: -540, scale: 0.34, rotateY: 8, blur: 4.6, opacity: 0.24, duration: 1.2 },
    ],
  },
  {
    active: { x: 64, y: 48, z: 0, scale: 1, rotateY: 1.5, blur: 0, opacity: 1, duration: 1.06 },
    slots: [
      { x: 30, y: 34, z: -270, scale: 0.55, rotateY: 14, blur: 2.0, opacity: 0.54, duration: 1.1 },
      { x: 89, y: 46, z: -360, scale: 0.46, rotateY: -17, blur: 3.0, opacity: 0.44, duration: 1.16 },
      { x: 48, y: 37, z: -500, scale: 0.36, rotateY: -7, blur: 4.2, opacity: 0.26, duration: 1.2 },
    ],
  },
];

function getDesktopSpatialPose(index, activeIndex, total) {
  const room = ROOM_COMPOSITIONS[activeIndex % ROOM_COMPOSITIONS.length];
  if (index === activeIndex) {
    return { ...room.active, role: 'active', interactive: true };
  }

  const forwardDist = (index - activeIndex + total) % total;
  const backwardDist = (activeIndex - index + total) % total;

  if (total <= 4) {
    let slotIdx = 2;
    if (activeIndex === 0) {
      slotIdx = Math.min(2, index - 1);
    } else if (backwardDist === 1) {
      slotIdx = 0;
    } else if (forwardDist === 1) {
      slotIdx = 1;
    }
    const pose = room.slots[Math.max(0, Math.min(2, slotIdx))];
    return { ...pose, role: 'secondary', interactive: true };
  }

  if (backwardDist === 1) return { ...room.slots[0], role: 'secondary', interactive: true };
  if (forwardDist === 1) return { ...room.slots[1], role: 'secondary', interactive: true };
  if (forwardDist === 2 || backwardDist === 2) {
    return { ...room.slots[2], role: 'secondary', interactive: true };
  }

  return {
    x: 52,
    y: 44,
    z: -780,
    scale: 0.22,
    rotateY: 0,
    blur: 8,
    opacity: 0,
    duration: 1.1,
    role: 'far',
    interactive: false,
  };
}

function getMobileClass(offset) {
  if (offset === 0) return 'gallery-stage__item--mobile-active';
  if (offset === -1) return 'gallery-stage__item--mobile-prev';
  if (offset === 1) return 'gallery-stage__item--mobile-next';
  return 'gallery-stage__item--mobile-far';
}

function ArtworkStageCard({
  artwork,
  index,
  activeIndex,
  total,
  isMobile,
  hasFailed,
  onImageError,
  onSelectArtwork,
  onInspectArtwork,
}) {
  const resolvedSrc = useResolvedImage(artwork.image_url);
  const offset = index - activeIndex;
  const isActive = offset === 0;
  const isLandscape = artwork.aspect === 'landscape';
  const showFallback = hasFailed || !resolvedSrc;

  const pose = getDesktopSpatialPose(index, activeIndex, total);
  const isInteractive = isMobile
    ? (isActive && !showFallback) || Math.abs(offset) === 1
    : (isActive && !showFallback) || pose.interactive;

  const handleFrameClick = () => {
    if (isActive && !showFallback) {
      onInspectArtwork(artwork);
    } else if (isInteractive) {
      onSelectArtwork(index);
    }
  };

  const desktopStyle = isMobile
    ? undefined
    : {
        transform: `translate3d(calc(${pose.x}vw - 50%), calc(${pose.y}vh - 50%), ${pose.z}px) scale(${pose.scale}) rotateY(${pose.rotateY}deg)`,
        opacity: pose.opacity,
        filter: `blur(${pose.blur}px) brightness(${isActive ? 1 : 0.94})`,
        zIndex: isActive ? 14 : pose.scale > 0.45 ? 8 : 4,
        transitionDuration: `${pose.duration}s`,
        pointerEvents: pose.interactive ? 'auto' : 'none',
      };

  const mobileClass = isMobile ? getMobileClass(offset) : '';
  const roleClass = isActive
    ? 'gallery-stage__item--active'
    : pose.role === 'far'
      ? 'gallery-stage__item--far'
      : 'gallery-stage__item--secondary';

  return (
    <article
      className={`gallery-stage__item ${roleClass} ${mobileClass}`}
      style={desktopStyle}
      aria-hidden={!isActive}
    >
      <div className="artwork-parallax">
        <div
          className={`artwork-frame-wrap${isActive && !showFallback ? ' is-inspectable' : ''}`}
          onClick={isInteractive ? handleFrameClick : undefined}
          role={isInteractive ? 'button' : undefined}
          tabIndex={isInteractive ? 0 : undefined}
          aria-label={
            isActive
              ? `Open full-screen view of ${artwork.title}`
              : isInteractive
                ? `View ${artwork.title}`
                : undefined
          }
          onKeyDown={
            isInteractive
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleFrameClick();
                  }
                }
              : undefined
          }
        >
          <div className="artwork-frame">
            <div className="artwork-frame__inner">
              <div className="artwork-frame__canvas">
                {showFallback ? (
                  <div className="artwork-frame__fallback">
                    <p className="artwork-frame__fallback-title">
                      {artwork.title}
                    </p>
                    <p className="artwork-frame__fallback-note">
                      {[artwork.medium, artwork.year].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                ) : (
                  <img
                    src={resolvedSrc}
                    alt={`${artwork.title}${artwork.medium ? `, ${artwork.medium}` : ''}${artwork.year ? ` (${artwork.year})` : ''}`}
                    className={`artwork-frame__img${
                      isLandscape ? ' artwork-frame__img--landscape' : ''
                    }`}
                    loading={Math.abs(offset) <= 1 ? 'eager' : 'lazy'}
                    draggable="false"
                    onError={() => onImageError(artwork.id)}
                  />
                )}
                <div className="artwork-frame__sheen" aria-hidden="true" />
              </div>
            </div>
          </div>
          {isActive && !showFallback && (
            <span className="artwork-frame__inspect-pill" aria-hidden="true">
              Inspect
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ArtworkStage({
  artworks,
  activeIndex,
  isMobile,
  onSelectArtwork,
  onInspectArtwork,
}) {
  const [failedIds, setFailedIds] = useState({});
  const total = artworks.length;

  const handleImageError = (id) => {
    setFailedIds((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section className="gallery-stage" aria-label="Exhibition artworks">
      {artworks.map((artwork, index) => (
        <ArtworkStageCard
          key={artwork.id}
          artwork={artwork}
          index={index}
          activeIndex={activeIndex}
          total={total}
          isMobile={isMobile}
          hasFailed={Boolean(failedIds[artwork.id])}
          onImageError={handleImageError}
          onSelectArtwork={onSelectArtwork}
          onInspectArtwork={onInspectArtwork}
        />
      ))}
    </section>
  );
}
