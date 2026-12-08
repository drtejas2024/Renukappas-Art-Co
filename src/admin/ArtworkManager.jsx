import { useState } from 'react';
import { galleryRepository } from '../services/galleryRepository.js';
import { useResolvedImage } from '../hooks/useResolvedImage.js';
import ArtworkForm from './ArtworkForm.jsx';

function formatPrice(price, currency = 'INR') {
  if (price === null || price === undefined || price === '') return 'Price on Enquiry';
  const numeric = Number(price);
  if (Number.isNaN(numeric)) return 'Price on Enquiry';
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

function ArtworkRow({
  artwork,
  index,
  total,
  onEdit,
  onMove,
  onTogglePublish,
  onToggleSold,
  onDelete,
}) {
  const thumbUrl = useResolvedImage(artwork.image_url);
  const isPublished = artwork.is_published !== false;
  const isSold = Boolean(artwork.is_sold);

  return (
    <article className="admin-artwork-row">
      {thumbUrl ? (
        <img
          src={thumbUrl}
          alt={artwork.title}
          className="admin-artwork-thumb"
        />
      ) : (
        <div className="admin-artwork-thumb admin-artwork-thumb--empty">
          No Img
        </div>
      )}

      <div>
        <h3 className="admin-artwork-info__title">{artwork.title}</h3>
        <p className="admin-artwork-info__meta">
          {[artwork.year, artwork.medium, artwork.size, formatPrice(artwork.price, artwork.currency)]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <div className="admin-badges">
          <span className="admin-badge">Order #{index + 1}</span>
          <span
            className={`admin-badge ${
              isPublished ? 'admin-badge--published' : 'admin-badge--draft'
            }`}
          >
            {isPublished ? 'Published' : 'Unpublished'}
          </span>
          <span
            className={`admin-badge ${
              isSold ? 'admin-badge--draft' : ''
            }`}
          >
            {isSold ? 'Sold' : 'Available'}
          </span>
        </div>
      </div>

      <div className="admin-row-actions">
        <button
          type="button"
          className="admin-btn-sm"
          onClick={() => onMove(index, -1)}
          disabled={index === 0}
          aria-label={`Move ${artwork.title} up`}
        >
          &uarr;
        </button>
        <button
          type="button"
          className="admin-btn-sm"
          onClick={() => onMove(index, 1)}
          disabled={index === total - 1}
          aria-label={`Move ${artwork.title} down`}
        >
          &darr;
        </button>
        <button
          type="button"
          className="admin-btn-sm"
          onClick={() => onTogglePublish(artwork)}
        >
          {isPublished ? 'Unpublish' : 'Publish'}
        </button>
        <button
          type="button"
          className="admin-btn-sm"
          onClick={() => onToggleSold(artwork)}
        >
          {isSold ? 'Mark Available' : 'Mark Sold'}
        </button>
        <button
          type="button"
          className="admin-btn-sm"
          onClick={() => onEdit(artwork)}
        >
          Edit
        </button>
        <button
          type="button"
          className="admin-btn-sm admin-btn-sm--danger"
          onClick={() => onDelete(artwork)}
        >
          Delete
        </button>
      </div>
    </article>
  );
}

export default function ArtworkManager({
  artworks = [],
  initialMode = 'list',
  onClearInitialMode,
}) {
  const [editingArtwork, setEditingArtwork] = useState(null);
  const [isAdding, setIsAdding] = useState(initialMode === 'add');
  const [confirmDeleteArtwork, setConfirmDeleteArtwork] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  const showAddForm = isAdding || initialMode === 'add';

  const closeForms = () => {
    setIsAdding(false);
    setEditingArtwork(null);
    onClearInitialMode?.();
  };

  const handleSaveNew = async (payload) => {
    setError('');
    await galleryRepository.addArtwork(payload);
    setStatusMessage(`Added "${payload.title}" to the exhibition.`);
    closeForms();
  };

  const handleSaveEdit = async (payload) => {
    if (!editingArtwork) return;
    setError('');
    await galleryRepository.updateArtwork(
      editingArtwork.id,
      payload,
      editingArtwork.image_url
    );
    setStatusMessage(`Updated "${payload.title}".`);
    closeForms();
  };

  const handleMove = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= artworks.length) return;
    setError('');
    try {
      const ids = artworks.map((a) => a.id);
      const [moved] = ids.splice(index, 1);
      ids.splice(targetIdx, 0, moved);
      await galleryRepository.reorderArtworks(ids);
      setStatusMessage('Updated exhibition artwork order.');
    } catch (err) {
      setError(err.message || 'Could not reorder artworks.');
    }
  };

  const handleTogglePublish = async (artwork) => {
    setError('');
    try {
      const updated = await galleryRepository.toggleArtworkPublish(
        artwork.id,
        artwork.is_published !== false
      );
      if (updated?.title) {
        setStatusMessage(
          `"${updated.title}" is now ${updated.is_published ? 'published' : 'unpublished'}.`
        );
      }
    } catch (err) {
      setError(err.message || 'Could not update publication status.');
    }
  };

  const handleToggleSold = async (artwork) => {
    setError('');
    try {
      const updated = await galleryRepository.toggleArtworkSold(
        artwork.id,
        Boolean(artwork.is_sold)
      );
      if (updated?.title) {
        setStatusMessage(
          `"${updated.title}" marked as ${updated.is_sold ? 'Sold' : 'Available'}.`
        );
      }
    } catch (err) {
      setError(err.message || 'Could not update sold status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteArtwork) return;
    setError('');
    try {
      const deletedTitle = confirmDeleteArtwork.title;
      await galleryRepository.deleteArtwork(
        confirmDeleteArtwork.id,
        confirmDeleteArtwork.image_url
      );
      setConfirmDeleteArtwork(null);
      setStatusMessage(`Deleted "${deletedTitle}".`);
    } catch (err) {
      setError(err.message || 'Could not delete artwork.');
    }
  };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <p className="admin-page-head__eyebrow">Collection</p>
          <h1 className="admin-page-head__title">Artwork Management</h1>
        </div>
        {!showAddForm && !editingArtwork && (
          <button
            type="button"
            className="btn-editorial btn-editorial--accent"
            onClick={() => {
              setStatusMessage('');
              setError('');
              setIsAdding(true);
            }}
          >
            + Add New Painting
          </button>
        )}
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

      {confirmDeleteArtwork && (
        <div className="admin-panel" role="alertdialog" aria-labelledby="delete-confirm-title">
          <h2 id="delete-confirm-title" className="admin-panel__title">
            Delete &ldquo;{confirmDeleteArtwork.title}&rdquo;?
          </h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
            This removes the painting and any uploaded image from the gallery.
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
              onClick={() => setConfirmDeleteArtwork(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showAddForm && (
        <ArtworkForm
          defaultSortOrder={artworks.length + 1}
          onSave={handleSaveNew}
          onCancel={closeForms}
        />
      )}

      {editingArtwork && (
        <ArtworkForm
          key={editingArtwork.id}
          initialArtwork={editingArtwork}
          defaultSortOrder={editingArtwork.sort_order}
          onSave={handleSaveEdit}
          onCancel={closeForms}
        />
      )}

      {!showAddForm && !editingArtwork && (
        <div className="admin-artwork-list">
          {artworks.length === 0 ? (
            <div className="admin-panel">
              <p style={{ color: 'var(--text-muted)' }}>
                No artworks are stored in the database yet. Click &ldquo;+ Add New
                Painting&rdquo; above to upload and publish your first artwork.
              </p>
            </div>
          ) : (
            artworks.map((artwork, index) => (
              <ArtworkRow
                key={artwork.id}
                artwork={artwork}
                index={index}
                total={artworks.length}
                onEdit={(item) => {
                  setStatusMessage('');
                  setEditingArtwork(item);
                }}
                onMove={handleMove}
                onTogglePublish={handleTogglePublish}
                onToggleSold={handleToggleSold}
                onDelete={(item) => setConfirmDeleteArtwork(item)}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
