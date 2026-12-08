import { useCallback, useEffect, useState } from 'react';
import { galleryRepository } from '../services/galleryRepository.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { defaultSiteSettings } from '../data/siteSettings.js';

export function useGalleryStore({ adminMode = false } = {}) {
  const [state, setState] = useState(() => {
    if (!isSupabaseConfigured) {
      const local = galleryRepository.getLocalSnapshot();
      return {
        ...local,
        loading: false,
        error: null,
        connectionStatus: 'demo',
      };
    }

    return {
      artworks: [],
      publishedArtworks: [],
      settings: { ...defaultSiteSettings },
      faqs: [],
      publishedFaqs: [],
      enquiries: [],
      loading: true,
      error: null,
      connectionStatus: 'connecting',
    };
  });

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured) {
      const local = galleryRepository.getLocalSnapshot();
      setState({
        ...local,
        loading: false,
        error: null,
        connectionStatus: 'demo',
      });
      return;
    }

    try {
      if (adminMode) {
        const adminData = await galleryRepository.fetchAdminData();
        setState({
          ...adminData,
          loading: false,
        });
      } else {
        const pub = await galleryRepository.fetchPublicCatalog();
        setState((prev) => ({
          ...prev,
          publishedArtworks: pub.publishedArtworks,
          settings: pub.settings,
          publishedFaqs: pub.publishedFaqs,
          loading: false,
          error: pub.error,
          connectionStatus: pub.connectionStatus,
        }));
      }
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Unable to connect to Supabase.',
        connectionStatus: 'error',
      }));
    }
  }, [adminMode]);

  useEffect(() => {
    refresh();
    return galleryRepository.subscribe(refresh);
  }, [refresh]);

  return { ...state, refresh };
}
