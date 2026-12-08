import { useEffect, useState } from 'react';
import { getImageUrl, isIndexedDbRef } from '../lib/imageStore.js';

export function useResolvedImage(imageRef) {
  const [resolvedUrl, setResolvedUrl] = useState(() =>
    isIndexedDbRef(imageRef) ? '' : imageRef || ''
  );

  useEffect(() => {
    let cancelled = false;

    if (!imageRef) {
      setResolvedUrl('');
      return undefined;
    }

    if (!isIndexedDbRef(imageRef)) {
      setResolvedUrl(imageRef);
      return undefined;
    }

    getImageUrl(imageRef)
      .then((url) => {
        if (!cancelled) {
          setResolvedUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedUrl('');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [imageRef]);

  return resolvedUrl;
}
