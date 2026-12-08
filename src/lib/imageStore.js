import { isSupabaseConfigured, supabase } from './supabase.js';

const DB_NAME = 'renukappas_art_media';
const DB_VERSION = 1;
const STORE_NAME = 'images';
const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB upload cap
const MAX_DIMENSION = 2000;

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const objectUrlCache = new Map();

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB unavailable'));
  });
}

function readImageDimensions(blob) {
  return new Promise((resolve, reject) => {
    const tempUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(tempUrl);
      resolve({ width: img.naturalWidth, height: img.naturalHeight, img });
    };
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      reject(new Error('Could not decode selected image file.'));
    };
    img.src = tempUrl;
  });
}

async function optimizeImageBlob(file) {
  const tempUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = tempUrl;
    });

    const origW = img.naturalWidth;
    const origH = img.naturalHeight;
    const aspect = origW >= origH ? 'landscape' : 'portrait';

    const scale = Math.min(1, MAX_DIMENSION / Math.max(origW, origH));
    const targetW = Math.max(1, Math.round(origW * scale));
    const targetH = Math.max(1, Math.round(origH * scale));

    if (scale === 1 && file.size <= 1.5 * 1024 * 1024) {
      return { blob: file, width: origW, height: origH, aspect };
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { blob: file, width: origW, height: origH, aspect };
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const quality = outputType === 'image/jpeg' ? 0.9 : undefined;

    const optimizedBlob = await new Promise((resolve) => {
      canvas.toBlob((b) => resolve(b || file), outputType, quality);
    });

    return {
      blob: optimizedBlob,
      width: targetW,
      height: targetH,
      aspect,
    };
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
}

function parseSupabaseStorageUrl(url) {
  if (typeof url !== 'string') return null;
  const marker = '/storage/v1/object/public/';
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rest = url.slice(idx + marker.length);
  const slashIdx = rest.indexOf('/');
  if (slashIdx === -1) return null;
  return {
    bucket: rest.slice(0, slashIdx),
    path: decodeURIComponent(rest.slice(slashIdx + 1)),
  };
}

export function isIndexedDbRef(src) {
  return typeof src === 'string' && src.startsWith('idb://');
}

export async function saveImageFile(file, bucket = 'artworks') {
  if (!file) {
    throw new Error('No image file selected.');
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or GIF image.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Image size must be 15 MB or smaller.');
  }

  const { blob, width, height, aspect } = await optimizeImageBlob(file);

  if (isSupabaseConfigured && supabase) {
    const ext =
      blob.type === 'image/png'
        ? 'png'
        : blob.type === 'image/webp'
          ? 'webp'
          : blob.type === 'image/gif'
            ? 'gif'
            : 'jpg';
    const safeName = (file.name || 'artwork')
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .slice(0, 40);
    const objectPath = `${Date.now()}-${safeName || 'image'}.${ext}`;

    const { error } = await supabase.storage
      .from(bucket)
      .upload(objectPath, blob, {
        contentType: blob.type || 'image/jpeg',
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      throw new Error(error.message || 'Supabase Storage upload failed.');
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
    return {
      ref: data.publicUrl,
      previewUrl: data.publicUrl,
      width,
      height,
      aspect,
    };
  }

  const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const db = await openDatabase();

  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({
      id,
      blob,
      name: file.name,
      type: blob.type,
      width,
      height,
      aspect,
      createdAt: Date.now(),
    });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error('Failed to store image.'));
  });

  const ref = `idb://${id}`;
  const previewUrl = URL.createObjectURL(blob);
  objectUrlCache.set(ref, previewUrl);

  return { ref, previewUrl, width, height, aspect };
}

export async function getImageUrl(imageRef) {
  if (!imageRef) return '';
  if (!isIndexedDbRef(imageRef)) return imageRef;

  if (objectUrlCache.has(imageRef)) {
    return objectUrlCache.get(imageRef);
  }

  const id = imageRef.slice('idb://'.length);
  const db = await openDatabase();
  const record = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error('Failed to read image.'));
  });

  if (!record?.blob) return '';
  const url = URL.createObjectURL(record.blob);
  objectUrlCache.set(imageRef, url);
  return url;
}

export async function deleteImageFile(imageRef) {
  if (!imageRef) return;

  if (isSupabaseConfigured && supabase) {
    const parsed = parseSupabaseStorageUrl(imageRef);
    if (parsed) {
      await supabase.storage.from(parsed.bucket).remove([parsed.path]);
    }
    return;
  }

  if (!isIndexedDbRef(imageRef)) return;
  const cached = objectUrlCache.get(imageRef);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(imageRef);
  }
  const id = imageRef.slice('idb://'.length);
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup failures
  }
}

export async function inspectImageDimensions(file) {
  return readImageDimensions(file);
}
