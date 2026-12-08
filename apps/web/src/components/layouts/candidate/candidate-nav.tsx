'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  UserRound,
  FileText,
  Send,
  Bookmark,
  Sparkles,
  Settings,
} from 'lucide-react';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
export function CandidateNav({ locale }: { locale: Locale }) {
  const t = dictionary(locale),
    path = usePathname();
  return (
    <nav
      className="candidate-nav"
      aria-label={locale === 'vi' ? 'Khu ứng viên' : 'Candidate navigation'}
    >
      {[
        ['', t.overview, LayoutDashboard],
        ['/profile', t.profile, UserRound],
        ['/cvs', t.cvs, FileText],
        ['/applications', t.applications, Send],
        ['/saved-jobs', t.saved, Bookmark],
        ['/recommended-jobs', t.recommended, Sparkles],
        ['/account', t.account, Settings],
      ].map(([url, label, Icon]) => {
        const dest =
            url === '/account'
              ? `/${locale}/account`
              : url === '/cvs'
                ? `/${locale}/cv`
                : `/${locale}/candidate${url}`,
          I = Icon as typeof Settings;
        return (
          <Link
            key={String(url)}
            href={
              url === '/account'
                ? `${dest}?returnTo=${encodeURIComponent(`/${locale}/candidate`)}`
                : dest
            }
            aria-current={(url === '' ? path === dest : path.startsWith(dest)) ? 'page' : undefined}
          >
            <I size={18} />
            {label as string}
          </Link>
        );
      })}
    </nav>
  );
}
