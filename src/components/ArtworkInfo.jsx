function formatPrice(price, currency = 'INR') {
  if (price === null || price === undefined || price === '') {
    return null;
  }
  const numeric = Number(price);
  if (Number.isNaN(numeric)) {
    return null;
  }
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(numeric);
  } catch {
    return `${currency} ${numeric}`;
  }
}

export default function ArtworkInfo({ artwork, index, settings, onEnquire }) {
  if (!artwork) return null;

  const formattedPrice = formatPrice(artwork.price, artwork.currency);
  const plateNumber = String(index + 1).padStart(2, '0');
  const enquireLabel = settings?.enquiry_button_text?.trim() || 'Enquire';

  return (
    <aside className="gallery-info" aria-live="polite">
      <div key={artwork.id} className="gallery-info__content">
        <p className="gallery-info__eyebrow">Room {plateNumber}</p>

        <h1 className="gallery-info__title">{artwork.title}</h1>

        <div className="gallery-info__meta">
          {artwork.year && <span>{artwork.year}</span>}
          {artwork.medium && (
            <>
              {artwork.year && (
                <span className="gallery-info__sep" aria-hidden="true">
                  &middot;
                </span>
              )}
              <span>{artwork.medium}</span>
            </>
          )}
          {artwork.size && (
            <>
              {(artwork.year || artwork.medium) && (
                <span className="gallery-info__sep" aria-hidden="true">
                  &middot;
                </span>
              )}
              <span>{artwork.size}</span>
            </>
          )}
        </div>

        {artwork.description && (
          <p className="gallery-info__description">{artwork.description}</p>
        )}

        <div className="gallery-info__footer">
          <div className="gallery-info__price-wrap">
            {artwork.is_sold ? (
              <span className="gallery-info__price">Private Collection · Sold</span>
            ) : (
              <>
                <span className="gallery-info__price">
                  {formattedPrice || 'Price on Enquiry'}
                </span>
                {formattedPrice && (
                  <span className="gallery-info__price-note">Sample</span>
                )}
              </>
            )}
          </div>
          <button
            type="button"
            className="gallery-info__enquire"
            onClick={() => onEnquire?.(artwork)}
          >
            {enquireLabel}
          </button>
        </div>
      </div>
    </aside>
  );
}
