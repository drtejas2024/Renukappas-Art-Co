import { useCallback, useEffect, useRef, useState } from 'react';

const TRANSITION_LOCK_MS = 1000;
const WHEEL_THRESHOLD = 12;
const SWIPE_THRESHOLD = 42;

export function useGalleryNavigation(total, { isDisabled = false } = {}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const isLockedRef = useRef(false);
  const lockTimerRef = useRef(null);
  const touchStartRef = useRef(null);

  useEffect(() => {
    if (total > 0 && activeIndex >= total) {
      setActiveIndex(total - 1);
    } else if (total === 0 && activeIndex !== 0) {
      setActiveIndex(0);
    }
  }, [total, activeIndex]);

  const engageLock = useCallback(() => {
    isLockedRef.current = true;
    if (lockTimerRef.current) {
      clearTimeout(lockTimerRef.current);
    }
    lockTimerRef.current = setTimeout(() => {
      isLockedRef.current = false;
      lockTimerRef.current = null;
    }, TRANSITION_LOCK_MS);
  }, []);

  const goToIndex = useCallback(
    (nextIndex) => {
      if (total <= 0) return;
      const clamped = Math.max(0, Math.min(total - 1, nextIndex));
      if (clamped === activeIndex) return;
      engageLock();
      setActiveIndex(clamped);
    },
    [activeIndex, total, engageLock]
  );

  const goPrev = useCallback(() => {
    if (isLockedRef.current || total <= 0) return;
    setActiveIndex((prev) => {
      if (prev <= 0) return prev;
      engageLock();
      return prev - 1;
    });
  }, [total, engageLock]);

  const goNext = useCallback(() => {
    if (isLockedRef.current || total <= 0) return;
    setActiveIndex((prev) => {
      if (prev >= total - 1) return prev;
      engageLock();
      return prev + 1;
    });
  }, [total, engageLock]);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
      }
    };
  }, []);

  // Mouse wheel navigation (one gesture -> one painting)
  useEffect(() => {
    const handleWheel = (event) => {
      if (isDisabled || window.innerWidth <= 768) return;

      event.preventDefault();
      if (isLockedRef.current) return;

      const delta =
        Math.abs(event.deltaY) >= Math.abs(event.deltaX)
          ? event.deltaY
          : event.deltaX;

      if (Math.abs(delta) < WHEEL_THRESHOLD) return;

      if (delta > 0) {
        goNext();
      } else {
        goPrev();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [isDisabled, goNext, goPrev]);

  // Keyboard ArrowLeft / ArrowRight navigation
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (isDisabled) return;

      const target = event.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        goPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDisabled, goNext, goPrev]);

  // Touch swipe navigation (swipe up -> next, swipe down -> prev)
  useEffect(() => {
    const handleTouchStart = (event) => {
      if (isDisabled || event.touches.length !== 1) return;
      const touch = event.touches[0];
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    };

    const handleTouchEnd = (event) => {
      if (isDisabled || !touchStartRef.current) return;
      if (event.changedTouches.length !== 1) {
        touchStartRef.current = null;
        return;
      }

      const touch = event.changedTouches[0];
      const dx = touchStartRef.current.x - touch.clientX;
      const dy = touchStartRef.current.y - touch.clientY;
      touchStartRef.current = null;

      if (isLockedRef.current) return;

      if (Math.abs(dy) >= Math.abs(dx) && Math.abs(dy) >= SWIPE_THRESHOLD) {
        if (dy > 0) {
          goNext();
        } else {
          goPrev();
        }
      } else if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) >= SWIPE_THRESHOLD) {
        if (dx > 0) {
          goNext();
        } else {
          goPrev();
        }
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDisabled, goNext, goPrev]);

  return {
    activeIndex,
    goToIndex,
    goPrev,
    goNext,
  };
}
