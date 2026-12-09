'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart } from 'lucide-react';
import { useSavedJobsSummary } from './save-job-heart';
import type { Locale } from '@/lib/routes';

const HIDDEN_PATH_SEGMENTS = ['/admin', '/recruiter', '/login', '/register', '/cv/builder'];

export function SavedJobsFloatingButton({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? '';
  const { role, count } = useSavedJobsSummary();
  const vi = locale === 'vi';

  if (role === 'ADMIN' || role === 'RECRUITER') return null;
  if (HIDDEN_PATH_SEGMENTS.some((seg) => pathname.includes(seg))) return null;

  const label = vi ? 'Danh sách việc làm đã lưu' : 'Saved jobs list';
  const badgeText = count > 99 ? '99+' : String(count);

  return (
    <div className="group fixed bottom-8 right-5 z-40 flex items-center">
      {/* Dark tooltip on hover (TopCV-style) */}
      <span
        role="tooltip"
        className="pointer-events-none relative mr-3 hidden whitespace-nowrap rounded-lg bg-[#1e293b] px-3.5 py-2 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 sm:inline-flex sm:items-center"
      >
        {label}
        <span
          aria-hidden="true"
          className="absolute -right-1.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 bg-[#1e293b]"
        />
      </span>

      <Link
        href={`/${locale}/candidate/saved-jobs`}
        title={label}
        className="relative inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#e2e8f0] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.14)] transition-all hover:scale-105 hover:border-[#0f5d4e]/40 hover:bg-[#ecf3ef]"
      >
        <Heart size={22} className="fill-[#0f5d4e] text-[#0f5d4e]" aria-hidden="true" />
        {/* Tên đọc = nhãn + số trên huy hiệu, khớp chữ hiển thị (không dùng aria-label đè lên). */}
        <span className="sr-only">{label} </span>
        <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0f5d4e] px-1 text-[11px] font-bold leading-none text-white shadow-xs">
          {badgeText}
        </span>
      </Link>
    </div>
  );
}
