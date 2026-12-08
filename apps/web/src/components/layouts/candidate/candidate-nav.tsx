'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, FileText, LayoutDashboard, Send, Sparkles, UserRound } from 'lucide-react';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';

export function CandidateNav({ locale }: { locale: Locale }) {
  const t = dictionary(locale);
  const path = usePathname();
  const vi = locale === 'vi';

  const items = [
    { url: '', label: vi ? 'Tài khoản' : 'Account', Icon: LayoutDashboard },
    { url: '/profile', label: t.profile, Icon: UserRound },
    { url: '/cvs', label: t.cvs, Icon: FileText },
    { url: '/applications', label: t.applications, Icon: Send },
    { url: '/saved-jobs', label: t.saved, Icon: Bookmark },
    { url: '/recommended-jobs', label: t.recommended, Icon: Sparkles },
  ];

  return (
    <nav className="candidate-nav" aria-label={vi ? 'Khu ứng viên' : 'Candidate navigation'}>
      {items.map(({ url, label, Icon }) => {
        const dest = url === '/cvs' ? `/${locale}/cv` : `/${locale}/candidate${url}`;
        const active = url === '' ? path === dest : path.startsWith(dest);
        return (
          <Link key={url || 'account'} href={dest} aria-current={active ? 'page' : undefined}>
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
