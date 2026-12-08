import { useState } from 'react';
import { galleryRepository } from '../services/galleryRepository.js';

export default function FAQManager({ faqs = [] }) {
  const [editingFaq, setEditingFaq] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [confirmDeleteFaq, setConfirmDeleteFaq] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  const openAdd = () => {
    setEditingFaq(null);
    setQuestion('');
    setAnswer('');
    setIsPublished(true);
    setIsAdding(true);
    setStatusMessage('');
    setError('');
  };

  const openEdit = (faq) => {
    setIsAdding(false);
    setEditingFaq(faq);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setIsPublished(faq.is_published !== false);
    setStatusMessage('');
    setError('');
  };

  const closeForm = () => {
    setIsAdding(false);
    setEditingFaq(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!question.trim() || !answer.trim()) return;
    setError('');

    try {
      if (editingFaq) {
        await galleryRepository.updateFaq(editingFaq.id, {
          question,
          answer,
          is_published: isPublished,
        });
        setStatusMessage('FAQ updated.');
      } else {
        await galleryRepository.addFaq({
          question,
          answer,
          is_published: isPublished,
          sort_order: faqs.length + 1,
        });
        setStatusMessage('New FAQ added to the Help page.');
      }
      closeForm();
    } catch (err) {
      setError(err.message || 'Could not save FAQ.');
    }
  };

  const handleMove = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= faqs.length) return;
    setError('');
    try {
      const ids = faqs.map((f) => f.id);
      const [moved] = ids.splice(index, 1);
      ids.splice(targetIdx, 0, moved);
      await galleryRepository.reorderFaqs(ids);
      setStatusMessage('FAQ order updated.');
    } catch (err) {
      setError(err.message || 'Could not reorder FAQs.');
    }
  };

  const handleTogglePublish = async (faq) => {
    setError('');
    try {
      const updated = await galleryRepository.toggleFaqPublish(
        faq.id,
        faq.is_published !== false
      );
      if (updated?.question) {
        setStatusMessage(
          `FAQ ${updated.is_published ? 'published' : 'unpublished'}.`
        );
      }
    } catch (err) {
      setError(err.message || 'Could not update FAQ visibility.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteFaq) return;
    setError('');
    try {
      await galleryRepository.deleteFaq(confirmDeleteFaq.id);
      setConfirmDeleteFaq(null);
      setStatusMessage('FAQ removed.');
    } catch (err) {
      setError(err.message || 'Could not delete FAQ.');
    }
  };

  const showForm = isAdding || Boolean(editingFaq);

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <p className="admin-page-head__eyebrow">Help Page</p>
          <h1 className="admin-page-head__title">FAQ Management</h1>
        </div>
        {!showForm && (
          <button
            type="button"
            className="btn-editorial btn-editorial--accent"
            onClick={openAdd}
          >
            + Add FAQ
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

      {confirmDeleteFaq && (
        <div className="admin-panel" role="alertdialog">
          <h2 className="admin-panel__title">Delete this FAQ?</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
            {confirmDeleteFaq.question}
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
              onClick={() => setConfirmDeleteFaq(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showForm ? (
        <section className="admin-panel">
          <h2 className="admin-panel__title">
            {editingFaq ? 'Edit FAQ' : 'Add New FAQ'}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="admin-field">
              <label htmlFor="faq-question" className="admin-label">
                Question *
              </label>
              <input
                id="faq-question"
                type="text"
                className="admin-input"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                required
              />
            </div>

            <div className="admin-field">
              <label htmlFor="faq-answer" className="admin-label">
                Answer *
              </label>
              <textarea
                id="faq-answer"
                className="admin-textarea"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                required
              />
            </div>

            <label className="admin-checkbox-row">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              <span>Visible on public Help page</span>
            </label>

            <div className="admin-form-actions">
              <button type="submit" className="btn-editorial btn-editorial--accent">
                {editingFaq ? 'Save FAQ' : 'Add FAQ'}
              </button>
              <button type="button" className="btn-editorial" onClick={closeForm}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      ) : (
        <div className="admin-artwork-list">
          {faqs.map((faq, index) => {
            const published = faq.is_published !== false;
            return (
              <article
                key={faq.id}
                className="admin-artwork-row"
                style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}
              >
                <div>
                  <h3 className="admin-artwork-info__title" style={{ fontSize: '1.28rem' }}>
                    {faq.question}
                  </h3>
                  <p className="admin-artwork-info__meta" style={{ marginBottom: '10px' }}>
                    {faq.answer}
                  </p>
                  <div className="admin-badges">
                    <span className="admin-badge">Order #{index + 1}</span>
                    <span
                      className={`admin-badge ${
                        published ? 'admin-badge--published' : 'admin-badge--draft'
                      }`}
                    >
                      {published ? 'Published' : 'Unpublished'}
                    </span>
                  </div>
                </div>

                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0}
                    aria-label="Move FAQ up"
                  >
                    &uarr;
                  </button>
                  <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === faqs.length - 1}
                    aria-label="Move FAQ down"
                  >
                    &darr;
                  </button>
                  <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => handleTogglePublish(faq)}
                  >
                    {published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => openEdit(faq)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="admin-btn-sm admin-btn-sm--danger"
                    onClick={() => setConfirmDeleteFaq(faq)}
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
