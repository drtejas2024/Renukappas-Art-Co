import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService.js';
import { useGalleryStore } from '../hooks/useGalleryStore.js';
import DashboardOverview from '../admin/DashboardOverview.jsx';
import ArtworkManager from '../admin/ArtworkManager.jsx';
import SiteSettings from '../admin/SiteSettings.jsx';
import FAQManager from '../admin/FAQManager.jsx';
import EnquiryManager from '../admin/EnquiryManager.jsx';
import LoadingScreen from '../components/LoadingScreen.jsx';
import '../styles/admin.css';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'artworks', label: 'Artworks' },
  { id: 'enquiries', label: 'Enquiries' },
  { id: 'about', label: 'About & Location' },
  { id: 'contact', label: 'Contact & Enquiry' },
  { id: 'faqs', label: 'Help & FAQs' },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [artworkInitialMode, setArtworkInitialMode] = useState('list');

  const { artworks, settings, faqs, enquiries, loading, error, connectionStatus } =
    useGalleryStore({ adminMode: true });

  const handleLogout = async () => {
    await authService.logout();
    navigate('/admin', { replace: true });
  };

  const handleStartAddArtwork = () => {
    setArtworkInitialMode('add');
    setActiveTab('artworks');
  };

  if (loading) {
    return <LoadingScreen label="Loading studio dashboard" />;
  }

  const badgeLabel =
    connectionStatus === 'connected'
      ? 'Connected'
      : connectionStatus === 'error'
        ? 'Connection error'
        : 'Demo mode';

  const badgeClass =
    connectionStatus === 'connected'
      ? 'admin-badge--published'
      : connectionStatus === 'error'
        ? 'admin-badge--error'
        : 'admin-badge--draft';

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Studio dashboard navigation">
        <div>
          <p className="admin-sidebar__brand">RENUKAPPA&apos;S ART</p>
          <p className="admin-sidebar__tag">Studio Management</p>

          <div style={{ marginBottom: '22px' }}>
            <span className={`admin-badge ${badgeClass}`}>{badgeLabel}</span>
          </div>

          <nav className="admin-nav">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`admin-nav__btn${activeTab === tab.id ? ' is-active' : ''}`}
                onClick={() => {
                  setArtworkInitialMode('list');
                  setActiveTab(tab.id);
                }}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="admin-sidebar__footer">
          <Link to="/" className="btn-editorial" style={{ width: '100%' }}>
            View Live Gallery
          </Link>
          <button
            type="button"
            className="btn-editorial"
            style={{ width: '100%' }}
            onClick={handleLogout}
          >
            Log Out
          </button>
        </div>
      </aside>

      <main className="admin-content">
        {error && (
          <div className="admin-alert admin-alert--error" role="alert">
            Supabase connection error: {error}
          </div>
        )}

        {activeTab === 'overview' && (
          <DashboardOverview
            artworks={artworks}
            enquiries={enquiries}
            connectionStatus={connectionStatus}
            connectionError={error}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onStartAddArtwork={handleStartAddArtwork}
          />
        )}

        {activeTab === 'artworks' && (
          <ArtworkManager
            artworks={artworks}
            initialMode={artworkInitialMode}
            onClearInitialMode={() => setArtworkInitialMode('list')}
          />
        )}

        {activeTab === 'enquiries' && <EnquiryManager enquiries={enquiries} />}

        {activeTab === 'about' && (
          <SiteSettings settings={settings} mode="about" />
        )}

        {activeTab === 'contact' && (
          <SiteSettings settings={settings} mode="contact" />
        )}

        {activeTab === 'faqs' && <FAQManager faqs={faqs} />}
      </main>
    </div>
  );
}
