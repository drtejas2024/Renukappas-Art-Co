import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import '../styles/help.css';

const ENQUIRY_STEPS = [
  {
    num: '01',
    title: 'Explore',
    text: 'Move through the exhibition room by scrolling, clicking neighbouring frames, or using arrow keys.',
  },
  {
    num: '02',
    title: 'Inspect',
    text: 'Select the active painting to open full-screen zoom and examine brushwork, surface texture, and proportion.',
  },
  {
    num: '03',
    title: 'Enquire',
    text: 'Click Enquire beneath any artwork to copy its reference details and view available contact channels.',
  },
  {
    num: '04',
    title: 'Connect',
    text: 'Confirm availability, framing, additional studio photographs, and private viewing directly with the artist.',
  },
];

export default function Help({ settings, faqs = [] }) {
  const [openFaqId, setOpenFaqId] = useState(faqs[0]?.id || null);

  const heading =
    settings?.help_heading?.trim() || 'Acquisitions, Viewing Appointments & Enquiries';
  const intro =
    settings?.help_content?.trim() ||
    'Every painting presented in Renukappa’s Art is an original work handled through personal correspondence.';

  const contactEmail = settings?.contact_email?.trim();
  const contactPhone = settings?.contact_phone?.trim();
  const whatsappNumber = settings?.whatsapp_number?.trim();
  const instagramUrl =
    settings?.instagram_url?.trim() || 'https://www.instagram.com/renukappas.co';
  const locationParts = [
    settings?.location_name?.trim(),
    settings?.city?.trim(),
    settings?.state?.trim(),
    settings?.country?.trim(),
  ].filter(Boolean);

  return (
    <div className="help-page">
      <Navbar />

      <main className="help-main">
        <header className="help-header">
          <p className="help-eyebrow">Visitor Guide &amp; Enquiries</p>
          <h1 className="help-title">{heading}</h1>
          <p className="help-intro">{intro}</p>
        </header>

        <section aria-label="How to enquire">
          <div className="help-steps">
            {ENQUIRY_STEPS.map((step) => (
              <div key={step.num} className="help-step">
                <span className="help-step__num">{step.num}</span>
                <h2 className="help-step__title">{step.title}</h2>
                <p className="help-step__text">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="help-grid">
          <div>
            <h2 className="help-section-heading">Frequently Asked Questions</h2>
            <div className="help-faq-list">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="help-faq-item">
                    <button
                      type="button"
                      className="help-faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    >
                      <span>{faq.question}</span>
                      <span className="help-faq-icon" aria-hidden="true">
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="help-faq-answer">{faq.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <aside id="contact">
            <h2 className="help-section-heading">Direct Contact</h2>
            <div className="help-contact-box">
              <div>
                <span className="help-contact-row__label">Email</span>
                {contactEmail ? (
                  <a
                    href={`mailto:${contactEmail}`}
                    className="help-contact-row__value"
                  >
                    {contactEmail}
                  </a>
                ) : (
                  <span className="help-contact-row__placeholder">
                    Email address will appear once configured.
                  </span>
                )}
              </div>

              <div>
                <span className="help-contact-row__label">Phone</span>
                {contactPhone ? (
                  <a
                    href={`tel:${contactPhone}`}
                    className="help-contact-row__value"
                  >
                    {contactPhone}
                  </a>
                ) : (
                  <span className="help-contact-row__placeholder">
                    Studio contact number to be confirmed by artist.
                  </span>
                )}
              </div>

              <div>
                <span className="help-contact-row__label">WhatsApp</span>
                {whatsappNumber ? (
                  <a
                    href={`https://wa.me/${whatsappNumber.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="help-contact-link"
                  >
                    Open WhatsApp &rarr;
                  </a>
                ) : (
                  <span className="help-contact-row__placeholder">
                    WhatsApp enquiry activates when a studio number is added.
                  </span>
                )}
              </div>

              <div>
                <span className="help-contact-row__label">Instagram</span>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="help-contact-link"
                >
                  @renukappas.co &rarr;
                </a>
              </div>

              <div>
                <span className="help-contact-row__label">Studio Location</span>
                {locationParts.length > 0 ? (
                  <p className="help-contact-row__value">
                    {locationParts.join(', ')}
                  </p>
                ) : (
                  <span className="help-contact-row__placeholder">
                    Location details placeholder — editable in studio settings.
                  </span>
                )}
              </div>

              <div>
                <Link to="/" className="btn-editorial">
                  Return to Collection
                </Link>
              </div>
            </div>
          </aside>
        </section>
      </main>

      <Footer settings={settings} />
    </div>
  );
}
