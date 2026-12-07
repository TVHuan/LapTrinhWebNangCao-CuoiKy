'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/** Immediate feedback for same-origin link navigation while the next route streams in. */
export function NavigationFeedback() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const currentUrl = `${pathname}${query ? `?${query}` : ''}`;
  const [pendingDestination, setPendingDestination] = useState<string | null>(null);
  const pending = pendingDestination !== null && pendingDestination !== currentUrl;
  const label = pathname.startsWith('/en') ? 'Loading page…' : 'Đang chuyển trang…';
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clear = () => {
      if (timeout.current) clearTimeout(timeout.current);
      timeout.current = null;
      setPendingDestination(null);
    };
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search &&
        destination.hash !== ''
      )
        return;
      if (destination.href === window.location.href) return;

      const destinationQuery = destination.searchParams.toString();
      setPendingDestination(
        `${destination.pathname}${destinationQuery ? `?${destinationQuery}` : ''}`,
      );
      if (timeout.current) clearTimeout(timeout.current);
      timeout.current = setTimeout(clear, 12000);
    };

    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', clear);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', clear);
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);

  useEffect(() => {
    if (pendingDestination !== currentUrl) return;
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = null;
    const reset = setTimeout(() => setPendingDestination(null), 0);
    return () => clearTimeout(reset);
  }, [currentUrl, pendingDestination]);

  if (!pending) return null;
  return (
    <div className="navigation-feedback" role="status" aria-live="polite" aria-label={label}>
      <span className="navigation-feedback__bar" />
      <span className="navigation-feedback__pill">
        <span className="navigation-feedback__spinner" aria-hidden="true" />
        {label}
      </span>
    </div>
  );
}
