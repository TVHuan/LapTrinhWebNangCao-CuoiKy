'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useState } from 'react';
import type { HeaderUser } from '@/features/auth/header-user';
import type { Locale } from '@/lib/routes';

type HeaderUserState = { user: HeaderUser | null; loading: boolean };

const HeaderUserContext = createContext<HeaderUserState>({ user: null, loading: false });

/**
 * `initialUser === undefined`: trang công khai được cache, không đọc phiên ở server nên
 * user được lấy ở client. Layout riêng tư (đã đọc phiên) truyền user sẵn, không gọi lại.
 */
export function HeaderUserProvider({
  initialUser,
  children,
}: {
  initialUser?: HeaderUser | null;
  children: React.ReactNode;
}) {
  const known = initialUser !== undefined;
  const [state, setState] = useState<HeaderUserState>({
    user: initialUser ?? null,
    loading: !known,
  });

  useEffect(() => {
    if (known) return;
    const controller = new AbortController();
    fetch('/api/header-user', {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<{ user: HeaderUser | null }>) : null))
      .then((body) => setState({ user: body?.user ?? null, loading: false }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ user: null, loading: false });
      });
    return () => controller.abort();
  }, [known]);

  return <HeaderUserContext.Provider value={state}>{children}</HeaderUserContext.Provider>;
}

export function useHeaderUser(): HeaderUserState {
  return useContext(HeaderUserContext);
}

export function BrandLink({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const { user } = useHeaderUser();
  const href =
    user?.role === 'ADMIN'
      ? `/${locale}/admin`
      : user?.role === 'RECRUITER'
        ? `/${locale}/recruiter`
        : `/${locale}`;
  return (
    <Link href={href} className="brand" aria-label="Internpath">
      {children}
    </Link>
  );
}
