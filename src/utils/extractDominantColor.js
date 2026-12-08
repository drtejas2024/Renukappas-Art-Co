const FALLBACK_GLOW = { r: 169, g: 138, b: 74 };
const colorCache = new Map();

/**
 * Downsamples an artwork image onto a 32x32 hidden canvas and computes
 * a muted atmospheric RGB colour biased toward saturated mid-tone pixels.
 */
export function extractDominantColor(imageUrl) {
  if (!imageUrl) {
    return Promise.resolve(FALLBACK_GLOW);
  }
  if (colorCache.has(imageUrl)) {
    return Promise.resolve(colorCache.get(imageUrl));
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const size = 32;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(FALLBACK_GLOW);
          return;
        }

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let weightedR = 0;
        let weightedG = 0;
        let weightedB = 0;
        let totalWeight = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const alpha = data[i + 3];
          if (alpha < 128) continue;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const delta = max - min;
          const brightness = (r + g + b) / (3 * 255);

          // Skip near-black shadow and near-white highlights so rich pigments dominate
          if (brightness < 0.08 || brightness > 0.92) continue;

          const saturation = max === 0 ? 0 : delta / max;
          if (saturation < 0.12) continue;

          const midtoneBias = 1 - Math.abs(brightness - 0.48);
          const weight = Math.pow(saturation, 1.5) * Math.max(0.25, midtoneBias);

          weightedR += r * weight;
          weightedG += g * weight;
          weightedB += b * weight;
          totalWeight += weight;
        }

        if (totalWeight <= 0) {
          colorCache.set(imageUrl, FALLBACK_GLOW);
          resolve(FALLBACK_GLOW);
          return;
        }

        // Lift very dark averages slightly so the atmospheric glow remains perceptible
        let r = Math.round(weightedR / totalWeight);
        let g = Math.round(weightedG / totalWeight);
        let b = Math.round(weightedB / totalWeight);

        const peak = Math.max(r, g, b);
        if (peak > 0 && peak < 115) {
          const boost = 115 / peak;
          r = Math.min(220, Math.round(r * boost));
          g = Math.min(220, Math.round(g * boost));
          b = Math.min(220, Math.round(b * boost));
        }

        const result = { r, g, b };
        colorCache.set(imageUrl, result);
        resolve(result);
      } catch {
        resolve(FALLBACK_GLOW);
      }
    };

    img.onerror = () => resolve(FALLBACK_GLOW);
    img.src = imageUrl;
  });
}
