import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useResolvedImage } from '../hooks/useResolvedImage.js';
import { galleryRepository } from '../services/galleryRepository.js';

function formatPrice(price, currency = 'INR') {
  if (price === null || price === undefined || price === '') return 'Price on Enquiry';
  const num = Number(price);
  if (Number.isNaN(num)) return 'Price on Enquiry';
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `${currency} ${num}`;
  }
}

function buildWhatsAppHref(number, message) {
  const digits = (number || '').replace(/[^\d]/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function formatEnquiryMessage(template, artwork) {
  const fallback = `Hello, I would like to enquire about "${artwork.title}" (${[artwork.year, artwork.medium, artwork.size].filter(Boolean).join(', ')}) from Renukappa's Art.`;
  const raw = template?.trim();
  if (!raw) return fallback;

  return raw
    .replace(/\{title\}/g, artwork.title || '')
    .replace(/\{year\}/g, artwork.year || '')
    .replace(/\{medium\}/g, artwork.medium || '')
    .replace(/\{size\}/g, artwork.size || '');
}

export default function EnquiryModal({ artwork, settings, onClose }) {
  const resolvedThumb = useResolvedImage(artwork?.image_url);
  const defaultMessage = artwork
    ? formatEnquiryMessage(settings?.enquiry_message, artwork)
    : '';

  const [visitorName, setVisitorName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState(defaultMessage);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    setMessage(defaultMessage);
    setSubmitError('');
    setSubmitSuccess(false);
  }, [artwork?.id, defaultMessage]);

  useEffect(() => {
    if (!artwork) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [artwork, onClose]);

  if (!artwork) return null;

  const contactPhone = settings?.contact_phone?.trim();
  const whatsappNumber = settings?.whatsapp_number?.trim();
  const contactEmail = settings?.contact_email?.trim();
  const instagramUrl =
    settings?.instagram_url?.trim() || 'https://www.instagram.com/renukappas.co';
  const whatsappHref = buildWhatsAppHref(whatsappNumber, message || defaultMessage);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    setSubmitting(true);

    try {
      await galleryRepository.submitEnquiry({
        artwork_id: artwork.id,
        artwork_title: artwork.title,
        visitor_name: visitorName,
        email,
        phone,
        message,
      });
      setSubmitSuccess(true);
      setVisitorName('');
      setEmail('');
      setPhone('');
    } catch (err) {
      setSubmitError(err.message || 'Could not submit enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="enquiry-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Enquire about ${artwork.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="enquiry-panel">
        <div className="enquiry-panel__header">
          <p className="enquiry-panel__eyebrow">Private Acquisition Enquiry</p>
          <button
            type="button"
            className="enquiry-panel__close"
            onClick={onClose}
            aria-label="Close enquiry dialog"
          >
            &times;
          </button>
        </div>

        <div className="enquiry-panel__artwork">
          {resolvedThumb && (
            <img
              src={resolvedThumb}
              alt={artwork.title}
              className="enquiry-panel__thumb"
            />
          )}
          <div>
            <h2 className="enquiry-panel__title">{artwork.title}</h2>
            <p className="enquiry-panel__meta">
              {[artwork.year, artwork.medium, artwork.size].filter(Boolean).join(' · ')}
            </p>
            <p className="enquiry-panel__price">
              {artwork.is_sold
                ? 'Private Collection (Sold)'
                : formatPrice(artwork.price, artwork.currency)}
            </p>
          </div>
        </div>

        {submitSuccess ? (
          <div className="enquiry-success-box" role="status">
            <p className="enquiry-success-box__title">Enquiry Received</p>
            <p className="enquiry-success-box__copy">
              Thank you. Your message regarding &ldquo;{artwork.title}&rdquo; has been
              recorded for the artist.
            </p>
            <button
              type="button"
              className="btn-editorial"
              onClick={onClose}
            >
              Return to Gallery
            </button>
          </div>
        ) : (
          <form className="enquiry-form" onSubmit={handleSubmit}>
            {submitError && (
              <div className="enquiry-alert-error" role="alert">
                {submitError}
              </div>
            )}

            <div className="enquiry-form__grid">
              <div className="enquiry-field">
                <label htmlFor="enq-name" className="enquiry-panel__label">
                  Your Name *
                </label>
                <input
                  id="enq-name"
                  type="text"
                  className="enquiry-input"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  required
                  placeholder="Full name"
                />
              </div>

              <div className="enquiry-field">
                <label htmlFor="enq-email" className="enquiry-panel__label">
                  Email Address *
                </label>
                <input
                  id="enq-email"
                  type="email"
                  className="enquiry-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div className="enquiry-field">
              <label htmlFor="enq-phone" className="enquiry-panel__label">
                Phone Number (Optional)
              </label>
              <input
                id="enq-phone"
                type="tel"
                className="enquiry-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 ..."
              />
            </div>

            <div className="enquiry-field">
              <label htmlFor="enq-message" className="enquiry-panel__label">
                Message
              </label>
              <textarea
                id="enq-message"
                className="enquiry-textarea"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
              />
            </div>

            <div className="enquiry-form__submit">
              <button
                type="submit"
                className="btn-editorial btn-editorial--accent"
                disabled={submitting}
              >
                {submitting ? 'Sending Enquiry...' : 'Send Enquiry'}
              </button>
            </div>
          </form>
        )}

        <div className="enquiry-panel__contacts">
          {contactPhone && (
            <div className="enquiry-contact-row">
              <span className="enquiry-panel__label">Direct Studio Phone</span>
              <a href={`tel:${contactPhone}`} className="enquiry-contact-value">
                {contactPhone}
              </a>
            </div>
          )}

          {contactEmail && (
            <div className="enquiry-contact-row">
              <span className="enquiry-panel__label">Studio Email</span>
              <a
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Artwork Enquiry: ${artwork.title}`)}&body=${encodeURIComponent(message || defaultMessage)}`}
                className="enquiry-contact-value"
              >
                {contactEmail}
              </a>
            </div>
          )}

          <div className="enquiry-panel__actions">
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-editorial"
              >
                WhatsApp
              </a>
            )}

            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-editorial"
            >
              Instagram
            </a>

            <Link to="/help" className="enquiry-help-link" onClick={onClose}>
              View Enquiry Guide
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
