import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { useResolvedImage } from '../hooks/useResolvedImage.js';
import '../styles/about.css';

export default function About({ settings }) {
  const artistName = settings?.artist_name?.trim() || 'Renukappa';
  const heading =
    settings?.about_heading?.trim() ||
    'Quiet Works Shaped by Memory, Light, and Pigment';
  const bio = settings?.artist_bio?.trim();
  const philosophy = settings?.artist_philosophy?.trim();
  const resolvedArtistImage = useResolvedImage(settings?.artist_image_url?.trim());

  const locationParts = [
    settings?.location_name?.trim(),
    settings?.address?.trim(),
    settings?.city?.trim(),
    settings?.state?.trim(),
    settings?.country?.trim(),
  ].filter(Boolean);

  const mapsUrl = settings?.google_maps_url?.trim();
  const contactEmail = settings?.contact_email?.trim();
  const contactPhone = settings?.contact_phone?.trim();
  const whatsappNumber = settings?.whatsapp_number?.trim();
  const instagramUrl =
    settings?.instagram_url?.trim() || 'https://www.instagram.com/renukappas.co';

  return (
    <div className="about-page">
      <Navbar />

      <main className="about-main">
        <section className="about-hero">
          <div>
            <p className="about-eyebrow">The Artist &middot; {artistName}</p>
            <h1 className="about-title">{heading}</h1>
            <p className="about-lead">
              {bio ||
                'Artist biography placeholder — editable from the studio settings once connected.'}
            </p>
          </div>

          <div className="about-portrait-frame">
            {resolvedArtistImage ? (
              <img
                src={resolvedArtistImage}
                alt={`Portrait of artist ${artistName}`}
                className="about-portrait-img"
              />
            ) : (
              <div className="about-portrait-placeholder">
                <span className="about-portrait-monogram" aria-hidden="true">
                  {artistName.charAt(0).toUpperCase()}
                </span>
                <p className="about-portrait-caption">
                  Artist Portrait Placeholder
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="about-sections">
          <div className="about-section--wide">
            <h2 className="about-section__heading">Artistic Philosophy</h2>
            <p className="about-section__body">
              {philosophy ||
                'Artistic philosophy placeholder — space for the artist to share their creative approach and materials.'}
            </p>
            <blockquote className="about-quote">
              &ldquo;Each canvas is built to reward stillness—offering quiet colour,
              layered depth, and light that shifts slowly across the day.&rdquo;
            </blockquote>
          </div>

          <div id="location">
            <h2 className="about-section__heading">Studio Location</h2>
            <div className="about-detail-list">
              {locationParts.length > 0 ? (
                <>
                  <div>
                    <span className="about-detail-item__label">Address</span>
                    <p className="about-detail-item__value">
                      {locationParts.join(', ')}
                    </p>
                  </div>
                  {mapsUrl && (
                    <div>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="about-detail-item__link"
                      >
                        Open in Google Maps &rarr;
                      </a>
                    </div>
                  )}
                </>
              ) : (
                <p className="about-detail-item__placeholder">
                  Studio address and visiting hours will appear here once configured by
                  the artist.
                </p>
              )}
            </div>
          </div>

          <div>
            <h2 className="about-section__heading">Contact &amp; Social</h2>
            <div className="about-detail-list">
              <div>
                <span className="about-detail-item__label">Email</span>
                {contactEmail ? (
                  <a
                    href={`mailto:${contactEmail}`}
                    className="about-detail-item__value"
                  >
                    {contactEmail}
                  </a>
                ) : (
                  <span className="about-detail-item__placeholder">
                    Studio email to be configured.
                  </span>
                )}
              </div>

              <div>
                <span className="about-detail-item__label">Phone</span>
                {contactPhone ? (
                  <a
                    href={`tel:${contactPhone}`}
                    className="about-detail-item__value"
                  >
                    {contactPhone}
                  </a>
                ) : (
                  <span className="about-detail-item__placeholder">
                    Direct phone number to be configured.
                  </span>
                )}
              </div>

              {whatsappNumber && (
                <div>
                  <span className="about-detail-item__label">WhatsApp</span>
                  <a
                    href={`https://wa.me/${whatsappNumber.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="about-detail-item__link"
                  >
                    Chat on WhatsApp &rarr;
                  </a>
                </div>
              )}

              <div>
                <span className="about-detail-item__label">Instagram</span>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="about-detail-item__link"
                >
                  @renukappas.co &rarr;
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer settings={settings} />
    </div>
  );
}
