'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Building2, ChevronDown, Layers, MapPin } from 'lucide-react';
import type { Locale } from '@/lib/routes';
import type { NavCatalogItem } from './jobs-nav-menu';

export function CompaniesNavMenu({
  locale,
  industries,
  locations,
}: {
  locale: Locale;
  industries: NavCatalogItem[];
  locations: NavCatalogItem[];
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() ?? '';
  const vi = locale === 'vi';
  const active = pathname.startsWith(`/${locale}/companies`);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const topIndustries = industries.slice(0, 8);
  const topLocations = locations.slice(0, 6);

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Link
        href={`/${locale}/companies`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(false)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[15px] font-semibold transition-colors ${
          active || open
            ? 'bg-emerald-50/80 text-emerald-700'
            : 'text-[#212529] hover:bg-emerald-50/60 hover:text-emerald-700'
        }`}
      >
        <span>{vi ? 'Khám phá công ty' : 'Companies'}</span>
        <ChevronDown
          size={15}
          className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </Link>

      {open && (
        <div className="absolute left-0 top-full z-50 pt-2.5">
          <div className="grid w-[740px] max-w-[calc(100vw-32px)] grid-cols-[260px_1fr] gap-6 rounded-2xl border border-[#e3e9e6] bg-white p-6 shadow-[0_18px_44px_rgba(15,23,42,0.13)]">
            {/* Left column: Overview & Locations */}
            <div className="space-y-4 border-r border-[#eef2f0] pr-5">
              <div>
                <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                  {vi ? 'Công ty' : 'Companies'}
                </p>
                <Link
                  href={`/${locale}/companies`}
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 rounded-xl bg-emerald-50/70 p-3 transition-colors hover:bg-emerald-50"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white">
                    <Building2 size={17} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-[#0f172a]">
                      {vi ? 'Tất cả doanh nghiệp' : 'All companies'}
                    </span>
                    <span className="block text-xs text-[#64748b]">
                      {vi ? 'Khám phá công ty đang tuyển' : 'Explore hiring teams'}
                    </span>
                  </span>
                </Link>
              </div>

              {topLocations.length > 0 && (
                <div>
                  <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                    {vi ? 'Công ty theo khu vực' : 'By location'}
                  </p>
                  <div className="space-y-1">
                    {topLocations.map((loc) => (
                      <Link
                        key={loc.id}
                        href={`/${locale}/companies?locationId=${loc.id}`}
                        prefetch={false}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-[#334155] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        <MapPin size={14} className="shrink-0 text-emerald-700" />
                        <span className="truncate">{loc.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right column: Companies by industry */}
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                  {vi ? 'Công ty theo lĩnh vực' : 'By industry'}
                </p>
                <Link
                  href={`/${locale}/companies`}
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                >
                  {vi ? 'Xem thêm' : 'View all'}
                  <ArrowRight size={12} />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                {topIndustries.map((ind) => (
                  <Link
                    key={ind.id}
                    href={`/${locale}/companies?industryId=${ind.id}`}
                    prefetch={false}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-[#1f2937] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <Layers size={14} className="shrink-0 text-emerald-600/80" />
                    <span className="truncate">{ind.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
