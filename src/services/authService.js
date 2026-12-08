import { DEMO_ADMIN_CONFIG } from '../config/demoAuth.js';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const AUTH_EVENT = 'renukappas:auth-changed';

function readStoredDemoSession() {
  try {
    const raw = localStorage.getItem(DEMO_ADMIN_CONFIG.sessionStorageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.authenticated && parsed?.email) {
      return { ...parsed, authorized: true };
    }
    return null;
  } catch {
    return null;
  }
}

async function verifyAdminAuthorization(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return false;
  }

  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id, role')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) {
      return false;
    }

    return data.user_id === userId && data.role === 'admin';
  } catch {
    return false;
  }
}

export const authService = {
  isSupabaseAuth: isSupabaseConfigured,

  getSession() {
    if (isSupabaseConfigured) {
      return null;
    }
    return readStoredDemoSession();
  },

  async getSessionAsync() {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data?.session?.user?.id) return null;

      const user = data.session.user;
      const authorized = await verifyAdminAuthorization(user.id);
      return {
        authenticated: true,
        authorized,
        email: user.email || '',
        userId: user.id,
      };
    }
    return readStoredDemoSession();
  },

  isAuthenticated() {
    if (isSupabaseConfigured) return false;
    return Boolean(readStoredDemoSession());
  },

  async login(identifier, password) {
    if (isSupabaseConfigured && supabase) {
      const email = (identifier || '').trim();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data?.user?.id) {
        throw new Error(error?.message || 'Invalid email or password.');
      }

      const authorized = await verifyAdminAuthorization(data.user.id);
      if (!authorized) {
        await supabase.auth.signOut();
        throw new Error(
          'Access denied: this account does not have administrator privileges.'
        );
      }

      const session = {
        authenticated: true,
        authorized: true,
        email: data.user.email || email,
        userId: data.user.id,
      };
      window.dispatchEvent(new Event(AUTH_EVENT));
      return session;
    }

    const cleanInput = (identifier || '').trim().toLowerCase();
    const expectedEmail = DEMO_ADMIN_CONFIG.email.trim().toLowerCase();
    const expectedUser = expectedEmail.split('@')[0];

    const matchesUser =
      cleanInput === expectedEmail || cleanInput === expectedUser;
    const matchesPass = password === DEMO_ADMIN_CONFIG.password;

    if (!matchesUser || !matchesPass) {
      throw new Error('Invalid admin email/username or password.');
    }

    const session = {
      authenticated: true,
      authorized: true,
      email: DEMO_ADMIN_CONFIG.email,
      loggedInAt: new Date().toISOString(),
    };

    localStorage.setItem(
      DEMO_ADMIN_CONFIG.sessionStorageKey,
      JSON.stringify(session)
    );
    window.dispatchEvent(new Event(AUTH_EVENT));
    return session;
  },

  async logout() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
      window.dispatchEvent(new Event(AUTH_EVENT));
      return;
    }
    localStorage.removeItem(DEMO_ADMIN_CONFIG.sessionStorageKey);
    window.dispatchEvent(new Event(AUTH_EVENT));
  },

  subscribe(listener) {
    if (isSupabaseConfigured && supabase) {
      const { data: subscription } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          if (!session?.user?.id) {
            listener(null);
            return;
          }
          verifyAdminAuthorization(session.user.id).then((authorized) => {
            listener({
              authenticated: true,
              authorized,
              email: session.user.email || '',
              userId: session.user.id,
            });
          });
        }
      );
      return () => {
        subscription?.subscription?.unsubscribe();
      };
    }

    const handler = () => listener(readStoredDemoSession());
    window.addEventListener(AUTH_EVENT, handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(AUTH_EVENT, handler);
      window.removeEventListener('storage', handler);
    };
  },
};
