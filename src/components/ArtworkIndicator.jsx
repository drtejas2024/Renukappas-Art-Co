export default function ArtworkIndicator({
  artworks,
  activeIndex,
  onSelectArtwork,
}) {
  const firstNum = artworks.length > 0 ? '01' : '00';
  const totalNum = String(artworks.length).padStart(2, '0');

  return (
    <nav className="gallery-indicator" aria-label="Artwork exhibition progress">
      <span className="gallery-indicator__edge-num gallery-indicator__edge-num--muted" aria-hidden="true">
        {firstNum}
      </span>

      <div className="gallery-indicator__track">
        <div className="gallery-indicator__line" aria-hidden="true" />
        {artworks.map((artwork, index) => {
          const isActive = index === activeIndex;
          const labelNum = String(index + 1).padStart(2, '0');

          return (
            <button
              key={artwork.id}
              type="button"
              className={`gallery-indicator__item${isActive ? ' is-active' : ''}`}
              onClick={() => onSelectArtwork(index)}
              aria-label={`Go to artwork ${index + 1}: ${artwork.title}`}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className="gallery-indicator__dot" aria-hidden="true" />
              <span className="gallery-indicator__num" aria-hidden="true">
                {labelNum}
              </span>
            </button>
          );
        })}
      </div>

      <span className="gallery-indicator__edge-num gallery-indicator__edge-num--muted" aria-hidden="true">
        {totalNum}
      </span>
    </nav>
  );
}
