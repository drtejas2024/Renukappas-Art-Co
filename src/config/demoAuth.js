/**
 * Local development demo authentication configuration.
 * Replaced by Supabase Authentication in the backend integration stage.
 */
export const DEMO_ADMIN_CONFIG = {
  email: import.meta.env.VITE_DEMO_ADMIN_EMAIL || 'admin@renukappasart.co',
  password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || 'RenukappaGallery!2026',
  sessionStorageKey: 'renukappas_art_demo_admin_session_v1',
};
