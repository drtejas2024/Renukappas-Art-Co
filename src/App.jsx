import { Routes, Route } from 'react-router-dom';
import Gallery from './pages/Gallery.jsx';
import About from './pages/About.jsx';
import Help from './pages/Help.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import NotFound from './pages/NotFound.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import { useGalleryStore } from './hooks/useGalleryStore.js';

export default function App() {
  const { publishedArtworks, settings, publishedFaqs, loading, error } =
    useGalleryStore({
      adminMode: false,
    });

  if (loading) {
    return <LoadingScreen label="Preparing exhibition" />;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Gallery
            artworks={publishedArtworks}
            settings={settings}
            error={error}
          />
        }
      />
      <Route path="/about" element={<About settings={settings} />} />
      <Route
        path="/help"
        element={<Help settings={settings} faqs={publishedFaqs} />}
      />
      <Route path="/admin" element={<AdminLogin />} />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFound settings={settings} />} />
    </Routes>
  );
}
