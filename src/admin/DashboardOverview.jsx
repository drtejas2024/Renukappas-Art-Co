export default function DashboardOverview({
  artworks = [],
  enquiries = [],
  connectionStatus = 'demo',
  connectionError = null,
  onNavigateTab,
  onStartAddArtwork,
}) {
  const totalArtworks = artworks.length;
  const publishedArtworks = artworks.filter((a) => a.is_published !== false).length;
  const unpublishedArtworks = totalArtworks - publishedArtworks;
  const soldArtworks = artworks.filter((a) => Boolean(a.is_sold)).length;
  const newEnquiries = enquiries.filter((e) => (e.status || 'new') === 'new').length;

  const statusMeta =
    connectionStatus === 'connected'
      ? {
          badgeClass: 'admin-badge--published',
          label: 'Connected',
          heading: 'Live Supabase Backend Active',
          copy: 'Database queries and Storage buckets are verified live. All artwork, setting, FAQ, and enquiry changes save directly to Supabase.',
        }
      : connectionStatus === 'error'
        ? {
            badgeClass: 'admin-badge--error',
            label: 'Connection error',
            heading: 'Supabase Connection Error',
            copy: connectionError || 'Unable to verify connection to Supabase.',
          }
        : {
            badgeClass: 'admin-badge--draft',
            label: 'Demo mode',
            heading: 'Local Demo Mode Active',
            copy: 'Supabase environment variables are not configured in the root .env file. Changes are saved locally in browser storage (localStorage + IndexedDB).',
          };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <p className="admin-page-head__eyebrow">RENUKAPPA&apos;S ART &middot; Studio</p>
          <h1 className="admin-page-head__title">Exhibition Overview</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span className={`admin-badge ${statusMeta.badgeClass}`}>
            {statusMeta.label}
          </span>
          <button
            type="button"
            className="btn-editorial btn-editorial--accent"
            onClick={onStartAddArtwork}
          >
            + Add Artwork
          </button>
        </div>
      </div>

      <div className="admin-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
        <div className="admin-stat-card">
          <span className="admin-stat-card__label">Total Artworks</span>
          <span className="admin-stat-card__value">{totalArtworks}</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__label">Published</span>
          <span className="admin-stat-card__value">{publishedArtworks}</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__label">Unpublished</span>
          <span className="admin-stat-card__value">{unpublishedArtworks}</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__label">Sold Works</span>
          <span className="admin-stat-card__value">{soldArtworks}</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__label">New Enquiries</span>
          <span className="admin-stat-card__value">{newEnquiries}</span>
        </div>
      </div>

      <section className="admin-panel">
        <h2 className="admin-panel__title">{statusMeta.heading}</h2>
        <p
          style={{
            fontSize: '0.88rem',
            color: 'var(--text-muted)',
            marginBottom: '20px',
            maxWidth: '66ch',
          }}
        >
          {statusMeta.copy}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <button
            type="button"
            className="btn-editorial"
            onClick={() => onNavigateTab('artworks')}
          >
            Manage Paintings
          </button>
          <button
            type="button"
            className="btn-editorial"
            onClick={() => onNavigateTab('enquiries')}
          >
            View Enquiries
          </button>
          <button
            type="button"
            className="btn-editorial"
            onClick={() => onNavigateTab('about')}
          >
            Edit About &amp; Location
          </button>
          <button
            type="button"
            className="btn-editorial"
            onClick={() => onNavigateTab('contact')}
          >
            Contact &amp; Enquiry Settings
          </button>
          <button
            type="button"
            className="btn-editorial"
            onClick={() => onNavigateTab('faqs')}
          >
            Manage Help &amp; FAQs
          </button>
        </div>
      </section>
    </div>
  );
}
