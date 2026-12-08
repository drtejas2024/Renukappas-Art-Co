import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService.js';
import '../styles/admin.css';

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(() => location.state?.authError || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    authService.getSessionAsync().then((session) => {
      if (!active || !session) return;
      if (session.authorized) {
        navigate('/admin/dashboard', { replace: true });
      } else {
        authService.logout();
        setError(
          'Access denied: this account does not have administrator privileges.'
        );
      }
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await authService.login(identifier, password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-login-heading">
        <p className="admin-login__brand">RENUKAPPA&apos;S ART</p>
        <h1 id="admin-login-heading" className="admin-login__title">
          Studio Portal
        </h1>
        <p className="admin-login__subtitle">
          Sign in with an authorized administrator account to manage exhibition
          artworks, enquiries, and studio information.
        </p>

        {error && (
          <div className="admin-alert admin-alert--error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="admin-field">
            <label htmlFor="admin-identifier" className="admin-label">
              {authService.isSupabaseAuth ? 'Administrator Email' : 'Email or Username'}
            </label>
            <input
              id="admin-identifier"
              type={authService.isSupabaseAuth ? 'email' : 'text'}
              className="admin-input"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              required
              placeholder="Enter studio email"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="admin-password" className="admin-label">
              Password
            </label>
            <div className="admin-password-wrap">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                className="admin-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                placeholder="Enter password"
              />
              <button
                type="button"
                className="admin-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn-editorial btn-editorial--accent"
            style={{ width: '100%' }}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing In...' : 'Enter Studio Dashboard'}
          </button>
        </form>

        <div className="admin-login__footer">
          <span>
            {authService.isSupabaseAuth
              ? 'Secured via Supabase Auth & admin_users'
              : 'Local demo mode (configure .env for Supabase)'}
          </span>
          <Link to="/" className="admin-link">
            Return to Gallery
          </Link>
        </div>
      </section>
    </main>
  );
}
