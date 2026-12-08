import { useRef, useState } from 'react';
import { saveImageFile } from '../lib/imageStore.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { useResolvedImage } from '../hooks/useResolvedImage.js';

export default function ArtworkForm({
  initialArtwork,
  defaultSortOrder = 1,
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(initialArtwork?.id);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    title: initialArtwork?.title || '',
    year: initialArtwork?.year || '',
    medium: initialArtwork?.medium || '',
    size: initialArtwork?.size || '',
    description: initialArtwork?.description || '',
    price:
      initialArtwork?.price === null || initialArtwork?.price === undefined
        ? ''
        : String(initialArtwork.price),
    currency: initialArtwork?.currency || 'INR',
    image_url: initialArtwork?.image_url || '',
    aspect: initialArtwork?.aspect || 'portrait',
    sort_order: initialArtwork?.sort_order ?? defaultSortOrder,
    is_published: initialArtwork?.is_published !== false,
    is_sold: Boolean(initialArtwork?.is_sold),
  });

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const resolvedPreview = useResolvedImage(form.image_url);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);

    try {
      const saved = await saveImageFile(file, 'artworks');
      setForm((prev) => ({
        ...prev,
        image_url: saved.ref,
        aspect: saved.aspect,
      }));
    } catch (err) {
      setError(err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = () => {
    updateField('image_url', '');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.title.trim()) {
      setError('Artwork title is required.');
      return;
    }

    if (form.is_published && !form.image_url) {
      setError(
        'Please upload an artwork image before publishing (or save as unpublished).'
      );
      return;
    }

    try {
      await onSave({
        ...form,
        price: form.price === '' ? null : Number(form.price),
        sort_order: Number(form.sort_order) || defaultSortOrder,
      });
    } catch (err) {
      setError(err.message || 'Could not save artwork.');
    }
  };

  return (
    <section className="admin-panel" aria-labelledby="artwork-form-title">
      <h2 id="artwork-form-title" className="admin-panel__title">
        {isEditing ? `Edit "${initialArtwork.title}"` : 'Add New Artwork'}
      </h2>

      {error && (
        <div className="admin-alert admin-alert--error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="admin-form-grid">
          <div className="admin-field admin-form-grid__full">
            <label htmlFor="art-title" className="admin-label">
              Artwork Title *
            </label>
            <input
              id="art-title"
              type="text"
              className="admin-input"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g., Botanical Study in Terracotta Urn"
              required
            />
          </div>

          <div className="admin-field">
            <label htmlFor="art-year" className="admin-label">
              Year Created
            </label>
            <input
              id="art-year"
              type="text"
              className="admin-input"
              value={form.year}
              onChange={(e) => updateField('year', e.target.value)}
              placeholder="e.g., 2025"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="art-medium" className="admin-label">
              Medium
            </label>
            <input
              id="art-medium"
              type="text"
              className="admin-input"
              value={form.medium}
              onChange={(e) => updateField('medium', e.target.value)}
              placeholder="e.g., Acrylic on Canvas"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="art-size" className="admin-label">
              Dimensions
            </label>
            <input
              id="art-size"
              type="text"
              className="admin-input"
              value={form.size}
              onChange={(e) => updateField('size', e.target.value)}
              placeholder="e.g., 30 × 40 inches"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="art-order" className="admin-label">
              Display Order
            </label>
            <input
              id="art-order"
              type="number"
              min="1"
              className="admin-input"
              value={form.sort_order}
              onChange={(e) => updateField('sort_order', e.target.value)}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="art-price" className="admin-label">
              Price (leave blank for &ldquo;Price on Enquiry&rdquo;)
            </label>
            <input
              id="art-price"
              type="number"
              min="0"
              step="1"
              className="admin-input"
              value={form.price}
              onChange={(e) => updateField('price', e.target.value)}
              placeholder="e.g., 148000"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="art-currency" className="admin-label">
              Currency
            </label>
            <select
              id="art-currency"
              className="admin-select"
              value={form.currency}
              onChange={(e) => updateField('currency', e.target.value)}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>

          <div className="admin-field admin-form-grid__full">
            <label htmlFor="art-description" className="admin-label">
              Artwork Description
            </label>
            <textarea
              id="art-description"
              className="admin-textarea"
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Write a concise gallery description..."
            />
          </div>

          <div className="admin-field admin-form-grid__full">
            <span className="admin-label">Artwork Image Upload</span>
            <div className="admin-upload-box">
              {resolvedPreview ? (
                <img
                  src={resolvedPreview}
                  alt={form.title || 'Artwork preview'}
                  className="admin-upload-preview"
                />
              ) : (
                <div className="admin-upload-placeholder">
                  No image selected
                </div>
              )}

              <div>
                <p style={{ fontSize: '0.84rem', marginBottom: '6px' }}>
                  Upload a JPG, PNG, WebP, or GIF image (up to 15 MB). Images are
                  automatically resized up to 2000px and uploaded to{' '}
                  {isSupabaseConfigured ? 'Supabase Storage' : 'IndexedDB'}.
                </p>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  Orientation detected: <strong>{form.aspect}</strong>
                </p>

                <input
                  ref={fileInputRef}
                  id="art-image-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="sr-only"
                />

                <div className="admin-upload-actions">
                  <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                  >
                    {uploading
                      ? 'Optimizing & Uploading...'
                      : form.image_url
                        ? 'Replace Image'
                        : 'Upload Image'}
                  </button>

                  {form.image_url && (
                    <button
                      type="button"
                      className="admin-btn-sm admin-btn-sm--danger"
                      onClick={handleRemoveImage}
                      disabled={uploading}
                    >
                      Remove Image
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="admin-field">
            <label className="admin-checkbox-row">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => updateField('is_published', e.target.checked)}
              />
              <span>Publish in public gallery</span>
            </label>
          </div>

          <div className="admin-field">
            <label className="admin-checkbox-row">
              <input
                type="checkbox"
                checked={form.is_sold}
                onChange={(e) => updateField('is_sold', e.target.checked)}
              />
              <span>Mark artwork as Sold</span>
            </label>
          </div>
        </div>

        <div className="admin-form-actions">
          <button
            type="submit"
            className="btn-editorial btn-editorial--accent"
            disabled={uploading}
          >
            {isEditing ? 'Save Artwork Changes' : 'Add Artwork to Gallery'}
          </button>
          <button type="button" className="btn-editorial" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
