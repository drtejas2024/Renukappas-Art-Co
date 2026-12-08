import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { authService } from '../services/authService.js';
import LoadingScreen from './LoadingScreen.jsx';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [status, setStatus] = useState(() =>
    authService.isSupabaseAuth
      ? 'checking'
      : authService.isAuthenticated()
        ? 'authorized'
        : 'unauthenticated'
  );

  useEffect(() => {
    let active = true;

    const evaluateSession = (session) => {
      if (!active) return;
      if (!session?.authenticated) {
        setStatus('unauthenticated');
        return;
      }
      if (!session.authorized) {
        authService.logout().finally(() => {
          if (active) setStatus('unauthorized');
        });
        return;
      }
      setStatus('authorized');
    };

    if (authService.isSupabaseAuth) {
      authService.getSessionAsync().then(evaluateSession);
    }

    const unsubscribe = authService.subscribe(evaluateSession);

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (status === 'checking') {
    return <LoadingScreen label="Verifying studio authorization" />;
  }

  if (status === 'unauthorized') {
    return (
      <Navigate
        to="/admin"
        replace
        state={{
          from: location.pathname,
          authError:
            'Access denied: this account does not have administrator privileges.',
        }}
      />
    );
  }

  if (status !== 'authorized') {
    return <Navigate to="/admin" replace state={{ from: location.pathname }} />;
  }

  return children;
}
