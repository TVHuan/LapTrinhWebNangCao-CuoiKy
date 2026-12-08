'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Menu } from 'lucide-react';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
export function MobileMenu({ locale }: { locale: Locale }) {
  const path = usePathname(),
    ref = useRef<HTMLDetailsElement>(null),
    t = dictionary(locale);
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  return (
    <details
      className="mobile-menu"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && ref.current) {
          ref.current.open = false;
          ref.current.querySelector('summary')?.focus();
        }
      }}
    >
      <summary aria-label="Menu">
        <Menu size={23} />
      </summary>
      <nav>
        {[
          ['/jobs', t.jobs],
          ['/companies', t.companies],
          ['/cv', t.cvs],
          ['/cv/templates', locale === 'vi' ? 'Mẫu CV' : 'CV Templates'],
          ['/candidate', t.overview],
          ['/register', t.register],
        ].map(([url, label]) => (
          <Link
            key={url}
            href={`/${locale}${url}`}
            onClick={() => {
              if (ref.current) ref.current.open = false;
            }}
          >
            {label}
          </Link>
        ))}
      </nav>
    </details>
  );
}
