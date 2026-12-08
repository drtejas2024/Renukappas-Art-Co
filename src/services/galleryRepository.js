import { placeholderArtworks } from '../data/placeholderArtworks.js';
import { defaultFaqs, defaultSiteSettings } from '../data/siteSettings.js';
import { deleteImageFile, isIndexedDbRef } from '../lib/imageStore.js';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const KEYS = {
  artworks: 'renukappas_art_artworks_v1',
  settings: 'renukappas_art_settings_v1',
  faqs: 'renukappas_art_faqs_v1',
  enquiries: 'renukappas_art_enquiries_v1',
};

const DATA_UPDATED_EVENT = 'renukappas:data-updated';

function emitDataUpdated() {
  window.dispatchEvent(new CustomEvent(DATA_UPDATED_EVENT));
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  emitDataUpdated();
}

function normalizeSortOrder(items) {
  return [...items]
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0))
    .map((item, idx) => ({ ...item, sort_order: idx + 1 }));
}

function ensureSeededArtworks() {
  const existing = readJson(KEYS.artworks, null);
  if (Array.isArray(existing)) {
    return normalizeSortOrder(existing);
  }
  const seeded = normalizeSortOrder(placeholderArtworks);
  localStorage.setItem(KEYS.artworks, JSON.stringify(seeded));
  return seeded;
}

function ensureSeededSettings() {
  const existing = readJson(KEYS.settings, null);
  if (existing && typeof existing === 'object') {
    return { ...defaultSiteSettings, ...existing };
  }
  localStorage.setItem(KEYS.settings, JSON.stringify(defaultSiteSettings));
  return { ...defaultSiteSettings };
}

function ensureSeededFaqs() {
  const existing = readJson(KEYS.faqs, null);
  if (Array.isArray(existing)) {
    return normalizeSortOrder(existing);
  }
  const seeded = normalizeSortOrder(defaultFaqs);
  localStorage.setItem(KEYS.faqs, JSON.stringify(seeded));
  return seeded;
}

function ensureLocalEnquiries() {
  const existing = readJson(KEYS.enquiries, null);
  if (Array.isArray(existing)) {
    return existing;
  }
  localStorage.setItem(KEYS.enquiries, JSON.stringify([]));
  return [];
}

export const galleryRepository = {
  isSupabaseMode: isSupabaseConfigured,

  // ---------------- INITIAL & SYNC FETCH ----------------
  getLocalSnapshot() {
    const artworks = ensureSeededArtworks();
    const faqs = ensureSeededFaqs();
    return {
      artworks,
      publishedArtworks: artworks.filter((a) => a.is_published !== false),
      settings: ensureSeededSettings(),
      faqs,
      publishedFaqs: faqs.filter((f) => f.is_published !== false),
      enquiries: ensureLocalEnquiries(),
    };
  },

  async fetchPublicCatalog() {
    if (!isSupabaseConfigured || !supabase) {
      const local = this.getLocalSnapshot();
      return {
        publishedArtworks: local.publishedArtworks,
        settings: local.settings,
        publishedFaqs: local.publishedFaqs,
        connectionStatus: 'demo',
        error: null,
      };
    }

    const [artRes, settingsRes, faqsRes] = await Promise.all([
      supabase
        .from('artworks')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase.from('site_settings').select('*').limit(1).maybeSingle(),
      supabase
        .from('faqs')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
    ]);

    const anyError = artRes.error || settingsRes.error || faqsRes.error;
    const dbArtworks = Array.isArray(artRes.data) ? artRes.data : [];
    const dbFaqs = Array.isArray(faqsRes.data) ? faqsRes.data : [];

    return {
      publishedArtworks: artRes.error ? [] : dbArtworks,
      settings: settingsRes.data
        ? { ...defaultSiteSettings, ...settingsRes.data }
        : { ...defaultSiteSettings },
      publishedFaqs: faqsRes.error ? [] : dbFaqs,
      connectionStatus: anyError ? 'error' : 'connected',
      error: anyError ? anyError.message : null,
    };
  },

  async fetchAdminData() {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ...this.getLocalSnapshot(),
        connectionStatus: 'demo',
        error: null,
      };
    }

    const [artRes, settingsRes, faqsRes, enqRes] = await Promise.all([
      supabase
        .from('artworks')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase.from('site_settings').select('*').limit(1).maybeSingle(),
      supabase
        .from('faqs')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('enquiries')
        .select('*, artworks(id, title, image_url)')
        .order('created_at', { ascending: false }),
    ]);

    const firstError =
      artRes.error || settingsRes.error || faqsRes.error || enqRes.error;

    const artworks = Array.isArray(artRes.data) ? artRes.data : [];
    const faqs = Array.isArray(faqsRes.data) ? faqsRes.data : [];
    const enquiries = Array.isArray(enqRes.data) ? enqRes.data : [];

    return {
      artworks,
      publishedArtworks: artworks.filter((a) => a.is_published !== false),
      settings: settingsRes.data
        ? { ...defaultSiteSettings, ...settingsRes.data }
        : { ...defaultSiteSettings },
      faqs,
      publishedFaqs: faqs.filter((f) => f.is_published !== false),
      enquiries,
      connectionStatus: firstError ? 'error' : 'connected',
      error: firstError ? firstError.message : null,
    };
  },

  // ---------------- ARTWORKS CRUD ----------------
  getArtworks() {
    return ensureSeededArtworks();
  },

  getPublishedArtworks() {
    return ensureSeededArtworks().filter((art) => art.is_published !== false);
  },

  async addArtwork(payload) {
    const parsedOrder = Number(payload.sort_order);
    const parsedPrice =
      payload.price === '' || payload.price === null || payload.price === undefined
        ? null
        : Number(payload.price);

    if (isSupabaseConfigured && supabase) {
      const insertRow = {
        title: (payload.title || 'Untitled Work').trim(),
        year: (payload.year || '').trim(),
        medium: (payload.medium || '').trim(),
        size: (payload.size || '').trim(),
        description: (payload.description || '').trim(),
        price: parsedPrice,
        currency: (payload.currency || 'INR').trim() || 'INR',
        image_url: payload.image_url || '',
        aspect: payload.aspect || 'portrait',
        is_published: payload.is_published !== false,
        is_sold: Boolean(payload.is_sold),
        sort_order: Number.isFinite(parsedOrder) && parsedOrder > 0 ? parsedOrder : 1,
      };

      const { data, error } = await supabase
        .from('artworks')
        .insert(insertRow)
        .select('*')
        .single();

      if (error) throw new Error(error.message || 'Could not add artwork.');
      emitDataUpdated();
      return data;
    }

    const current = ensureSeededArtworks();
    const id = `art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextOrder =
      Number.isFinite(parsedOrder) && parsedOrder > 0
        ? parsedOrder
        : current.length + 1;

    const newArtwork = {
      id,
      title: (payload.title || 'Untitled Work').trim(),
      year: (payload.year || '').trim(),
      medium: (payload.medium || '').trim(),
      size: (payload.size || '').trim(),
      description: (payload.description || '').trim(),
      price: parsedPrice,
      currency: (payload.currency || 'INR').trim() || 'INR',
      image_url: payload.image_url || '',
      aspect: payload.aspect || 'portrait',
      is_published: payload.is_published !== false,
      is_sold: Boolean(payload.is_sold),
      sort_order: nextOrder,
      created_at: new Date().toISOString(),
    };

    const next = normalizeSortOrder([...current, newArtwork]);
    writeJson(KEYS.artworks, next);
    return newArtwork;
  },

  async updateArtwork(id, updates, previousImageUrl = null) {
    if (isSupabaseConfigured && supabase) {
      if (
        updates.image_url !== undefined &&
        previousImageUrl &&
        previousImageUrl !== updates.image_url
      ) {
        await deleteImageFile(previousImageUrl);
      }

      const patch = {};
      if (updates.title !== undefined) patch.title = updates.title.trim();
      if (updates.year !== undefined) patch.year = updates.year.trim();
      if (updates.medium !== undefined) patch.medium = updates.medium.trim();
      if (updates.size !== undefined) patch.size = updates.size.trim();
      if (updates.description !== undefined) {
        patch.description = updates.description.trim();
      }
      if (updates.price !== undefined) {
        patch.price =
          updates.price === '' || updates.price === null
            ? null
            : Number(updates.price);
      }
      if (updates.currency !== undefined) {
        patch.currency = updates.currency.trim() || 'INR';
      }
      if (updates.image_url !== undefined) patch.image_url = updates.image_url;
      if (updates.aspect !== undefined) patch.aspect = updates.aspect;
      if (updates.is_published !== undefined) {
        patch.is_published = Boolean(updates.is_published);
      }
      if (updates.is_sold !== undefined) patch.is_sold = Boolean(updates.is_sold);
      if (updates.sort_order !== undefined) {
        patch.sort_order = Number(updates.sort_order) || 1;
      }

      const { data, error } = await supabase
        .from('artworks')
        .update(patch)
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw new Error(error.message || 'Could not update artwork.');
      emitDataUpdated();
      return data;
    }

    const current = ensureSeededArtworks();
    const existing = current.find((a) => a.id === id);
    if (!existing) {
      throw new Error('Artwork not found.');
    }

    if (
      updates.image_url !== undefined &&
      existing.image_url !== updates.image_url &&
      isIndexedDbRef(existing.image_url)
    ) {
      await deleteImageFile(existing.image_url);
    }

    const updated = current.map((art) => {
      if (art.id !== id) return art;
      const nextPrice =
        updates.price === undefined
          ? art.price
          : updates.price === '' || updates.price === null
            ? null
            : Number(updates.price);

      return {
        ...art,
        ...updates,
        title:
          updates.title !== undefined ? updates.title.trim() : art.title,
        year: updates.year !== undefined ? updates.year.trim() : art.year,
        medium:
          updates.medium !== undefined ? updates.medium.trim() : art.medium,
        size: updates.size !== undefined ? updates.size.trim() : art.size,
        description:
          updates.description !== undefined
            ? updates.description.trim()
            : art.description,
        price: nextPrice,
        currency:
          updates.currency !== undefined
            ? updates.currency.trim() || 'INR'
            : art.currency,
        sort_order:
          updates.sort_order !== undefined
            ? Number(updates.sort_order) || art.sort_order
            : art.sort_order,
      };
    });

    const normalized = normalizeSortOrder(updated);
    writeJson(KEYS.artworks, normalized);
    return normalized.find((a) => a.id === id);
  },

  async deleteArtwork(id, imageUrl = null) {
    if (isSupabaseConfigured && supabase) {
      if (imageUrl) {
        await deleteImageFile(imageUrl);
      }
      const { error } = await supabase.from('artworks').delete().eq('id', id);
      if (error) throw new Error(error.message || 'Could not delete artwork.');
      emitDataUpdated();
      return true;
    }

    const current = ensureSeededArtworks();
    const target = current.find((a) => a.id === id);
    if (target && isIndexedDbRef(target.image_url)) {
      await deleteImageFile(target.image_url);
    }
    const remaining = normalizeSortOrder(current.filter((a) => a.id !== id));
    writeJson(KEYS.artworks, remaining);
    return remaining;
  },

  async toggleArtworkPublish(id, currentPublished) {
    if (isSupabaseConfigured && supabase) {
      return this.updateArtwork(id, { is_published: !currentPublished });
    }
    const current = ensureSeededArtworks();
    const target = current.find((a) => a.id === id);
    if (!target) return current;
    return this.updateArtwork(id, { is_published: !target.is_published });
  },

  async toggleArtworkSold(id, currentSold) {
    if (isSupabaseConfigured && supabase) {
      return this.updateArtwork(id, { is_sold: !currentSold });
    }
    const current = ensureSeededArtworks();
    const target = current.find((a) => a.id === id);
    if (!target) return current;
    return this.updateArtwork(id, { is_sold: !target.is_sold });
  },

  async reorderArtworks(orderedIds) {
    if (isSupabaseConfigured && supabase) {
      await Promise.all(
        orderedIds.map((id, index) =>
          supabase
            .from('artworks')
            .update({ sort_order: index + 1 })
            .eq('id', id)
        )
      );
      emitDataUpdated();
      return orderedIds;
    }

    const current = ensureSeededArtworks();
    const byId = new Map(current.map((item) => [item.id, item]));
    const reordered = orderedIds
      .map((id, index) => {
        const item = byId.get(id);
        return item ? { ...item, sort_order: index + 1 } : null;
      })
      .filter(Boolean);

    const seen = new Set(orderedIds);
    current.forEach((item) => {
      if (!seen.has(item.id)) {
        reordered.push({ ...item, sort_order: reordered.length + 1 });
      }
    });

    writeJson(KEYS.artworks, reordered);
    return reordered;
  },

  // ---------------- SITE SETTINGS ----------------
  getSiteSettings() {
    return ensureSeededSettings();
  },

  async updateSiteSettings(updates, previousArtistImage = null) {
    if (isSupabaseConfigured && supabase) {
      if (
        updates.artist_image_url !== undefined &&
        previousArtistImage &&
        previousArtistImage !== updates.artist_image_url
      ) {
        await deleteImageFile(previousArtistImage);
      }

      const payload = {
        singleton_key: 'default',
        artist_name: updates.artist_name ?? '',
        artist_bio: updates.artist_bio ?? '',
        artist_philosophy: updates.artist_philosophy ?? '',
        artist_image_url: updates.artist_image_url ?? '',
        location_name: updates.location_name ?? '',
        address: updates.address ?? '',
        city: updates.city ?? '',
        state: updates.state ?? '',
        country: updates.country ?? '',
        google_maps_url: updates.google_maps_url ?? '',
        contact_email: updates.contact_email ?? '',
        contact_phone: updates.contact_phone ?? '',
        whatsapp_number: updates.whatsapp_number ?? '',
        instagram_url: updates.instagram_url ?? '',
        about_heading: updates.about_heading ?? '',
        help_heading: updates.help_heading ?? '',
        help_content: updates.help_content ?? '',
        enquiry_button_text: updates.enquiry_button_text ?? 'Enquire',
        enquiry_message: updates.enquiry_message ?? '',
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('site_settings')
        .upsert(payload, { onConflict: 'singleton_key' })
        .select('*')
        .single();

      if (error) throw new Error(error.message || 'Could not update settings.');
      emitDataUpdated();
      return data;
    }

    const current = ensureSeededSettings();
    if (
      updates.artist_image_url !== undefined &&
      current.artist_image_url !== updates.artist_image_url &&
      isIndexedDbRef(current.artist_image_url)
    ) {
      await deleteImageFile(current.artist_image_url);
    }

    const next = {
      ...current,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    writeJson(KEYS.settings, next);
    return next;
  },

  // ---------------- FAQS CRUD ----------------
  getFaqs() {
    return ensureSeededFaqs();
  },

  getPublishedFaqs() {
    return ensureSeededFaqs().filter((faq) => faq.is_published !== false);
  },

  async addFaq(payload) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('faqs')
        .insert({
          question: (payload.question || '').trim(),
          answer: (payload.answer || '').trim(),
          sort_order: Number(payload.sort_order) || 1,
          is_published: payload.is_published !== false,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message || 'Could not add FAQ.');
      emitDataUpdated();
      return data;
    }

    const current = ensureSeededFaqs();
    const id = `faq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newFaq = {
      id,
      question: (payload.question || '').trim(),
      answer: (payload.answer || '').trim(),
      sort_order: Number(payload.sort_order) || current.length + 1,
      is_published: payload.is_published !== false,
      created_at: new Date().toISOString(),
    };
    const next = normalizeSortOrder([...current, newFaq]);
    writeJson(KEYS.faqs, next);
    return newFaq;
  },

  async updateFaq(id, updates) {
    if (isSupabaseConfigured && supabase) {
      const patch = {};
      if (updates.question !== undefined) patch.question = updates.question.trim();
      if (updates.answer !== undefined) patch.answer = updates.answer.trim();
      if (updates.sort_order !== undefined) {
        patch.sort_order = Number(updates.sort_order) || 1;
      }
      if (updates.is_published !== undefined) {
        patch.is_published = Boolean(updates.is_published);
      }

      const { data, error } = await supabase
        .from('faqs')
        .update(patch)
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message || 'Could not update FAQ.');
      emitDataUpdated();
      return data;
    }

    const current = ensureSeededFaqs();
    const next = normalizeSortOrder(
      current.map((faq) => {
        if (faq.id !== id) return faq;
        return {
          ...faq,
          ...updates,
          question:
            updates.question !== undefined
              ? updates.question.trim()
              : faq.question,
          answer:
            updates.answer !== undefined ? updates.answer.trim() : faq.answer,
          sort_order:
            updates.sort_order !== undefined
              ? Number(updates.sort_order) || faq.sort_order
              : faq.sort_order,
        };
      })
    );
    writeJson(KEYS.faqs, next);
    return next.find((f) => f.id === id);
  },

  async deleteFaq(id) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('faqs').delete().eq('id', id);
      if (error) throw new Error(error.message || 'Could not delete FAQ.');
      emitDataUpdated();
      return true;
    }

    const current = ensureSeededFaqs();
    const next = normalizeSortOrder(current.filter((f) => f.id !== id));
    writeJson(KEYS.faqs, next);
    return next;
  },

  async toggleFaqPublish(id, currentPublished) {
    if (isSupabaseConfigured && supabase) {
      return this.updateFaq(id, { is_published: !currentPublished });
    }
    const current = ensureSeededFaqs();
    const target = current.find((f) => f.id === id);
    if (!target) return current;
    return this.updateFaq(id, { is_published: !target.is_published });
  },

  async reorderFaqs(orderedIds) {
    if (isSupabaseConfigured && supabase) {
      await Promise.all(
        orderedIds.map((id, idx) =>
          supabase.from('faqs').update({ sort_order: idx + 1 }).eq('id', id)
        )
      );
      emitDataUpdated();
      return orderedIds;
    }

    const current = ensureSeededFaqs();
    const byId = new Map(current.map((f) => [f.id, f]));
    const reordered = orderedIds
      .map((id, idx) => {
        const item = byId.get(id);
        return item ? { ...item, sort_order: idx + 1 } : null;
      })
      .filter(Boolean);
    writeJson(KEYS.faqs, reordered);
    return reordered;
  },

  // ---------------- ENQUIRIES ----------------
  async submitEnquiry(payload) {
    const visitorName = (payload.visitor_name || '').trim();
    const email = (payload.email || '').trim();
    const phone = (payload.phone || '').trim();
    const message = (payload.message || '').trim();

    if (!visitorName || !email) {
      throw new Error('Please provide your name and email address.');
    }

    if (isSupabaseConfigured && supabase) {
      // Only attach artwork_id if it's a real UUID (not local 'art-01' placeholder id)
      const isUuid =
        typeof payload.artwork_id === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          payload.artwork_id
        );

      const { error } = await supabase.from('enquiries').insert({
        artwork_id: isUuid ? payload.artwork_id : null,
        artwork_title: payload.artwork_title || null,
        visitor_name: visitorName,
        email,
        phone: phone || null,
        message: message || null,
      });

      if (error) {
        throw new Error(error.message || 'Could not submit enquiry.');
      }
      emitDataUpdated();
      return { ok: true };
    }

    const current = ensureLocalEnquiries();
    const entry = {
      id: `enq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      artwork_id: payload.artwork_id || null,
      artwork_title: payload.artwork_title || null,
      visitor_name: visitorName,
      email,
      phone,
      message,
      status: 'new',
      created_at: new Date().toISOString(),
    };
    writeJson(KEYS.enquiries, [entry, ...current]);
    return entry;
  },

  async updateEnquiryStatus(id, status) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('enquiries')
        .update({ status })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message || 'Could not update status.');
      emitDataUpdated();
      return data;
    }

    const current = ensureLocalEnquiries();
    const next = current.map((e) => (e.id === id ? { ...e, status } : e));
    writeJson(KEYS.enquiries, next);
    return next.find((e) => e.id === id);
  },

  async deleteEnquiry(id) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('enquiries').delete().eq('id', id);
      if (error) throw new Error(error.message || 'Could not delete enquiry.');
      emitDataUpdated();
      return true;
    }

    const current = ensureLocalEnquiries();
    const next = current.filter((e) => e.id !== id);
    writeJson(KEYS.enquiries, next);
    return next;
  },

  // ---------------- SUBSCRIPTION ----------------
  subscribe(listener) {
    const handler = () => listener();
    window.addEventListener(DATA_UPDATED_EVENT, handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(DATA_UPDATED_EVENT, handler);
      window.removeEventListener('storage', handler);
    };
  },
};
