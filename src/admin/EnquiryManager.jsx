import { useState } from 'react';
import { galleryRepository } from '../services/galleryRepository.js';

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function EnquiryManager({ enquiries = [] }) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  const handleStatusChange = async (id, nextStatus) => {
    setError('');
    try {
      await galleryRepository.updateEnquiryStatus(id, nextStatus);
      setStatusMessage(`Enquiry marked as ${nextStatus}.`);
    } catch (err) {
      setError(err.message || 'Could not update enquiry status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    setError('');
    try {
      await galleryRepository.deleteEnquiry(confirmDeleteId);
      setConfirmDeleteId(null);
      setStatusMessage('Enquiry deleted.');
    } catch (err) {
      setError(err.message || 'Could not delete enquiry.');
    }
  };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <p className="admin-page-head__eyebrow">Visitor Correspondence</p>
          <h1 className="admin-page-head__title">Enquiries</h1>
        </div>
      </div>

      {error && (
        <div className="admin-alert admin-alert--error" role="alert">
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="admin-alert admin-alert--success" role="status">
          {statusMessage}
        </div>
      )}

      {confirmDeleteId && (
        <div className="admin-panel" role="alertdialog">
          <h2 className="admin-panel__title">Delete this enquiry?</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
            This permanently removes the visitor enquiry record.
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              className="admin-btn-sm admin-btn-sm--danger"
              onClick={handleConfirmDelete}
            >
              Confirm Delete
            </button>
            <button
              type="button"
              className="admin-btn-sm"
              onClick={() => setConfirmDeleteId(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {enquiries.length === 0 ? (
        <div className="admin-panel">
          <p style={{ color: 'var(--text-muted)' }}>
            No visitor enquiries have been submitted yet. When visitors enquire about
            an artwork on the public gallery, their messages will appear here.
          </p>
        </div>
      ) : (
        <div className="admin-artwork-list">
          {enquiries.map((enquiry) => {
            const artTitle =
              enquiry.artworks?.title || enquiry.artwork_title || 'General Studio Enquiry';
            const status = enquiry.status || 'new';

            return (
              <article
                key={enquiry.id}
                className="admin-artwork-row"
                style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'start' }}
              >
                <div>
                  <h3 className="admin-artwork-info__title" style={{ fontSize: '1.35rem' }}>
                    {enquiry.visitor_name}
                  </h3>
                  <p className="admin-artwork-info__meta">
                    {[
                      enquiry.email,
                      enquiry.phone,
                      `Artwork: ${artTitle}`,
                      formatDate(enquiry.created_at),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {enquiry.message && (
                    <p style={{ fontSize: '0.88rem', marginBottom: '12px', lineHeight: 1.65 }}>
                      {enquiry.message}
                    </p>
                  )}
                  <div className="admin-badges">
                    <span
                      className={`admin-badge ${
                        status === 'new'
                          ? 'admin-badge--draft'
                          : status === 'contacted'
                            ? 'admin-badge--published'
                            : ''
                      }`}
                    >
                      {status}
                    </span>
                  </div>
                </div>

                <div className="admin-row-actions">
                  <select
                    aria-label={`Status for ${enquiry.visitor_name}`}
                    className="admin-select"
                    style={{ width: 'auto', padding: '7px 10px', fontSize: '0.72rem' }}
                    value={status}
                    onChange={(e) => handleStatusChange(enquiry.id, e.target.value)}
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="closed">Closed</option>
                  </select>
                  <button
                    type="button"
                    className="admin-btn-sm admin-btn-sm--danger"
                    onClick={() => setConfirmDeleteId(enquiry.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
