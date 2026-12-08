import { Link } from 'react-router-dom';

export default function Footer({ settings }) {
  const instagramUrl = settings?.instagram_url?.trim();
  const hasLocation = Boolean(
    settings?.location_name?.trim() ||
      settings?.city?.trim() ||
      settings?.address?.trim() ||
      settings?.google_maps_url?.trim()
  );
  const hasContact = Boolean(
    settings?.contact_email?.trim() ||
      settings?.contact_phone?.trim() ||
      settings?.whatsapp_number?.trim()
  );
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <Link to="/" className="site-footer__brand">
          RENUKAPPA&apos;S ART
        </Link>

        <div className="site-footer__links">
          {instagramUrl && (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="site-footer__link"
            >
              Instagram
            </a>
          )}
          {hasLocation && (
            <Link to="/about#location" className="site-footer__link">
              Location
            </Link>
          )}
          {hasContact && (
            <Link to="/help#contact" className="site-footer__link">
              Contact
            </Link>
          )}
        </div>

        <p className="site-footer__copy">
          &copy; {year} Renukappa&apos;s Art. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
