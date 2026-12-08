import { useEffect, useRef, useState } from 'react';
import { galleryRepository } from '../services/galleryRepository.js';
import { saveImageFile } from '../lib/imageStore.js';
import { useResolvedImage } from '../hooks/useResolvedImage.js';

export default function SiteSettings({ settings, mode = 'about' }) {
  const [form, setForm] = useState(() => ({ ...settings }));
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');
  const [uploadingPortrait, setUploadingPortrait] = useState(false);
  const portraitInputRef = useRef(null);

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  const resolvedPortrait = useResolvedImage(form.artist_image_url);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (savedNotice) setSavedNotice('');
  };

  const handlePortraitUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingPortrait(true);
    try {
      const saved = await saveImageFile(file, 'artist-assets');
      updateField('artist_image_url', saved.ref);
    } catch (err) {
      setError(err.message || 'Could not upload artist portrait.');
    } finally {
      setUploadingPortrait(false);
      if (portraitInputRef.current) portraitInputRef.current.value = '';
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await galleryRepository.updateSiteSettings(
        form,
        settings?.artist_image_url
      );
      setSavedNotice('Settings saved and reflected on the public website.');
    } catch (err) {
      setError(err.message || 'Unable to save settings.');
    }
  };

  const isAboutMode = mode === 'about';

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <p className="admin-page-head__eyebrow">
            {isAboutMode ? 'Artist & Studio Profile' : 'Visitor Enquiries'}
          </p>
          <h1 className="admin-page-head__title">
            {isAboutMode
              ? 'About & Website Settings'
              : 'Contact & Enquiry Settings'}
          </h1>
        </div>
      </div>

      {error && (
        <div className="admin-alert admin-alert--error" role="alert">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="admin-alert admin-alert--success" role="status">
          {savedNotice}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {isAboutMode ? (
          <>
            <section className="admin-panel">
              <h2 className="admin-panel__title">Artist Introduction</h2>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="set-artist-name" className="admin-label">
                    Artist Name
                  </label>
                  <input
                    id="set-artist-name"
                    type="text"
                    className="admin-input"
                    value={form.artist_name || ''}
                    onChange={(e) => updateField('artist_name', e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-about-heading" className="admin-label">
                    About Page Heading
                  </label>
                  <input
                    id="set-about-heading"
                    type="text"
                    className="admin-input"
                    value={form.about_heading || ''}
                    onChange={(e) => updateField('about_heading', e.target.value)}
                  />
                </div>

                <div className="admin-field admin-form-grid__full">
                  <label htmlFor="set-artist-bio" className="admin-label">
                    Artist Biography
                  </label>
                  <textarea
                    id="set-artist-bio"
                    className="admin-textarea"
                    value={form.artist_bio || ''}
                    onChange={(e) => updateField('artist_bio', e.target.value)}
                  />
                </div>

                <div className="admin-field admin-form-grid__full">
                  <label htmlFor="set-artist-philosophy" className="admin-label">
                    Artistic Philosophy
                  </label>
                  <textarea
                    id="set-artist-philosophy"
                    className="admin-textarea"
                    value={form.artist_philosophy || ''}
                    onChange={(e) => updateField('artist_philosophy', e.target.value)}
                  />
                </div>

                <div className="admin-field admin-form-grid__full">
                  <span className="admin-label">Artist Portrait (Optional)</span>
                  <div className="admin-upload-box">
                    {resolvedPortrait ? (
                      <img
                        src={resolvedPortrait}
                        alt={form.artist_name || 'Artist portrait'}
                        className="admin-upload-preview"
                      />
                    ) : (
                      <div className="admin-upload-placeholder">
                        Portrait Placeholder
                      </div>
                    )}
                    <div>
                      <p style={{ fontSize: '0.84rem', marginBottom: '10px' }}>
                        Upload an artist photograph to display on the About page, or
                        leave empty to show the editorial monogram frame.
                      </p>
                      <input
                        ref={portraitInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handlePortraitUpload}
                        className="sr-only"
                      />
                      <div className="admin-upload-actions">
                        <button
                          type="button"
                          className="admin-btn-sm"
                          onClick={() => portraitInputRef.current?.click()}
                          disabled={uploadingPortrait}
                        >
                          {uploadingPortrait
                            ? 'Uploading...'
                            : form.artist_image_url
                              ? 'Replace Portrait'
                              : 'Upload Portrait'}
                        </button>
                        {form.artist_image_url && (
                          <button
                            type="button"
                            className="admin-btn-sm admin-btn-sm--danger"
                            onClick={() => updateField('artist_image_url', '')}
                          >
                            Remove Portrait
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="admin-panel">
              <h2 className="admin-panel__title">Studio / Gallery Location</h2>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="set-loc-name" className="admin-label">
                    Studio or Gallery Name
                  </label>
                  <input
                    id="set-loc-name"
                    type="text"
                    className="admin-input"
                    value={form.location_name || ''}
                    onChange={(e) => updateField('location_name', e.target.value)}
                    placeholder="Leave blank if unconfigured"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-address" className="admin-label">
                    Street Address
                  </label>
                  <input
                    id="set-address"
                    type="text"
                    className="admin-input"
                    value={form.address || ''}
                    onChange={(e) => updateField('address', e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-city" className="admin-label">
                    City
                  </label>
                  <input
                    id="set-city"
                    type="text"
                    className="admin-input"
                    value={form.city || ''}
                    onChange={(e) => updateField('city', e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-state" className="admin-label">
                    State
                  </label>
                  <input
                    id="set-state"
                    type="text"
                    className="admin-input"
                    value={form.state || ''}
                    onChange={(e) => updateField('state', e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-country" className="admin-label">
                    Country
                  </label>
                  <input
                    id="set-country"
                    type="text"
                    className="admin-input"
                    value={form.country || ''}
                    onChange={(e) => updateField('country', e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-maps-url" className="admin-label">
                    Google Maps URL
                  </label>
                  <input
                    id="set-maps-url"
                    type="url"
                    className="admin-input"
                    value={form.google_maps_url || ''}
                    onChange={(e) => updateField('google_maps_url', e.target.value)}
                    placeholder="https://maps.google.com/..."
                  />
                </div>
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="admin-panel">
              <h2 className="admin-panel__title">Contact &amp; Social Channels</h2>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="set-email" className="admin-label">
                    Contact Email
                  </label>
                  <input
                    id="set-email"
                    type="email"
                    className="admin-input"
                    value={form.contact_email || ''}
                    onChange={(e) => updateField('contact_email', e.target.value)}
                    placeholder="studio@renukappasart.co"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-phone" className="admin-label">
                    Contact Phone Number
                  </label>
                  <input
                    id="set-phone"
                    type="text"
                    className="admin-input"
                    value={form.contact_phone || ''}
                    onChange={(e) => updateField('contact_phone', e.target.value)}
                    placeholder="+91 ..."
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-whatsapp" className="admin-label">
                    WhatsApp Number (with country code)
                  </label>
                  <input
                    id="set-whatsapp"
                    type="text"
                    className="admin-input"
                    value={form.whatsapp_number || ''}
                    onChange={(e) => updateField('whatsapp_number', e.target.value)}
                    placeholder="e.g., 9198XXXXXXXX"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-instagram" className="admin-label">
                    Instagram URL
                  </label>
                  <input
                    id="set-instagram"
                    type="url"
                    className="admin-input"
                    value={form.instagram_url || ''}
                    onChange={(e) => updateField('instagram_url', e.target.value)}
                  />
                </div>
              </div>
            </section>

            <section className="admin-panel">
              <h2 className="admin-panel__title">Enquiry &amp; Help Copy</h2>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="set-enquire-btn" className="admin-label">
                    Enquiry Button Text
                  </label>
                  <input
                    id="set-enquire-btn"
                    type="text"
                    className="admin-input"
                    value={form.enquiry_button_text || ''}
                    onChange={(e) =>
                      updateField('enquiry_button_text', e.target.value)
                    }
                    placeholder="Enquire"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="set-help-heading" className="admin-label">
                    Help Page Heading
                  </label>
                  <input
                    id="set-help-heading"
                    type="text"
                    className="admin-input"
                    value={form.help_heading || ''}
                    onChange={(e) => updateField('help_heading', e.target.value)}
                  />
                </div>

                <div className="admin-field admin-form-grid__full">
                  <label htmlFor="set-enquiry-msg" className="admin-label">
                    Enquiry Message Template (supports {'{title}'}, {'{year}'},{' '}
                    {'{medium}'}, {'{size}'})
                  </label>
                  <textarea
                    id="set-enquiry-msg"
                    className="admin-textarea"
                    value={form.enquiry_message || ''}
                    onChange={(e) => updateField('enquiry_message', e.target.value)}
                  />
                </div>

                <div className="admin-field admin-form-grid__full">
                  <label htmlFor="set-help-content" className="admin-label">
                    Help Page Introduction
                  </label>
                  <textarea
                    id="set-help-content"
                    className="admin-textarea"
                    value={form.help_content || ''}
                    onChange={(e) => updateField('help_content', e.target.value)}
                  />
                </div>
              </div>
            </section>
          </>
        )}

        <div className="admin-form-actions" style={{ borderTop: 'none', paddingTop: 0 }}>
          <button type="submit" className="btn-editorial btn-editorial--accent">
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
