'use client';
import { useEffect, useRef } from 'react';

/** Debounce synchronous storage, but flush the most recent draft when leaving. */
export function useDraftStorage(
  key: string,
  value: unknown,
  enabled: boolean,
  onError?: () => void,
) {
  const latest = useRef({ key, value, enabled, onError });
  useEffect(() => {
    latest.current = { key, value, enabled, onError };
  }, [key, value, enabled, onError]);
  useEffect(() => {
    const flush = () => {
      const draft = latest.current;
      if (!draft.enabled || draft.key !== key) return;
      try {
        localStorage.setItem(key, JSON.stringify(draft.value));
      } catch {
        draft.onError?.();
      }
    };
    const timer = setTimeout(flush, 400);
    return () => clearTimeout(timer);
  }, [key, value, enabled]);
  useEffect(() => {
    const flush = () => {
      const draft = latest.current;
      if (!draft.enabled || draft.key !== key) return;
      try {
        localStorage.setItem(key, JSON.stringify(draft.value));
      } catch {
        /* Device storage is optional. */
      }
    };
    window.addEventListener('pagehide', flush);
    return () => {
      flush();
      window.removeEventListener('pagehide', flush);
    };
  }, [key]);
}
