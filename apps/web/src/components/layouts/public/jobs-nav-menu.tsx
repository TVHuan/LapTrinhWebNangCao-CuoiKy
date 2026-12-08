'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  ChevronDown,
  Coins,
  FileCheck2,
  Globe,
  Laptop,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import type { Locale } from '@/lib/routes';

export interface NavCatalogItem {
  id: string;
  name: string;
}

export function JobsNavMenu({
  locale,
  industries,
  locations,
  skills,
  positions,
}: {
  locale: Locale;
  industries: NavCatalogItem[];
  locations: NavCatalogItem[];
  skills: NavCatalogItem[];
  positions: NavCatalogItem[];
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() ?? '';
  const vi = locale === 'vi';
  const active = pathname.startsWith(`/${locale}/jobs`);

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

  const quickItems = [
    { href: `/${locale}/jobs`, label: vi ? 'Tìm việc làm' : 'Browse all jobs', Icon: Search },
    {
      href: `/${locale}/candidate/saved-jobs`,
      label: vi ? 'Việc làm đã lưu' : 'Saved jobs',
      Icon: Bookmark,
    },
    {
      href: `/${locale}/candidate/applications`,
      label: vi ? 'Việc làm đã ứng tuyển' : 'Applied jobs',
      Icon: FileCheck2,
    },
    {
      href: `/${locale}/candidate/recommended-jobs`,
      label: vi ? 'Việc làm phù hợp' : 'Recommended jobs',
      Icon: Sparkles,
    },
  ];

  const modeFilters = [
    {
      href: `/${locale}/jobs?isPaid=true`,
      label: vi ? 'Thực tập có trợ cấp' : 'Paid internships',
      Icon: Coins,
    },
    {
      href: `/${locale}/jobs?workMode=REMOTE`,
      label: vi ? 'Làm việc từ xa (Remote)' : 'Remote',
      Icon: Globe,
    },
    {
      href: `/${locale}/jobs?workMode=HYBRID`,
      label: vi ? 'Kết hợp (Hybrid)' : 'Hybrid',
      Icon: Laptop,
    },
  ];

  const topPositions = positions.slice(0, 12);
  const topSkills = skills.slice(0, 8);
  const topIndustries = industries.slice(0, 6);
  const topLocations = locations.slice(0, 6);

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Link
        href={`/${locale}/jobs`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(false)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[15px] font-semibold transition-colors ${
          active || open
            ? 'bg-emerald-50/80 text-emerald-700'
            : 'text-[#212529] hover:bg-emerald-50/60 hover:text-emerald-700'
        }`}
      >
        <span>{vi ? 'Tìm việc thực tập' : 'Internships'}</span>
        <ChevronDown
          size={15}
          className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </Link>

      {open && (
        <div className="absolute left-0 top-full z-50 pt-2.5">
          <div className="grid w-[960px] max-w-[calc(100vw-32px)] grid-cols-[225px_1.45fr_1fr] gap-6 rounded-2xl border border-[#e3e9e6] bg-white p-6 shadow-[0_18px_44px_rgba(15,23,42,0.13)]">
            {/* Column 1: Quick Job Links & Work Mode */}
            <div className="space-y-4 border-r border-[#eef2f0] pr-5">
              <div>
                <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                  {vi ? 'Việc làm' : 'Jobs'}
                </p>
                <div className="space-y-1">
                  {quickItems.map(({ href, label, Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      prefetch={false}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#1f2937] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <Icon size={16} className="shrink-0 text-emerald-700" />
                      <span className="truncate">{label}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#eef2f0] pt-3.5">
                <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                  {vi ? 'Lọc nhanh' : 'Quick filters'}
                </p>
                <div className="space-y-1">
                  {modeFilters.map(({ href, label, Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      prefetch={false}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#334155] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <Icon size={15} className="shrink-0 text-emerald-700" />
                      <span className="truncate">{label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Column 2: By Position + Skills */}
            <div className="space-y-4 border-r border-[#eef2f0] pr-5">
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                    {vi ? 'Việc làm theo vị trí' : 'Jobs by position'}
                  </p>
                  <Link
                    href={`/${locale}/jobs`}
                    prefetch={false}
                    onClick={() => setOpen(false)}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                  >
                    {vi ? 'Tất cả' : 'All'}
                    <ArrowRight size={12} />
                  </Link>
                </div>
                {topPositions.length > 0 ? (
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                    {topPositions.map((pos) => (
                      <Link
                        key={pos.id}
                        href={`/${locale}/jobs?positionId=${pos.id}`}
                        prefetch={false}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-[#1f2937] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        <Briefcase size={14} className="shrink-0 text-emerald-600/80" />
                        <span className="truncate">{pos.name}</span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#64748b]">
                    {vi ? 'Xem danh sách toàn bộ tin thực tập.' : 'Explore all open internships.'}
                  </p>
                )}
              </div>

              {topSkills.length > 0 && (
                <div className="border-t border-[#eef2f0] pt-3.5">
                  <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                    {vi ? 'Việc làm theo kỹ năng' : 'Jobs by skill'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {topSkills.map((skill) => (
                      <Link
                        key={skill.id}
                        href={`/${locale}/jobs?skills=${skill.id}`}
                        prefetch={false}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 text-xs font-medium text-[#334155] transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        {skill.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Column 3: By Industry & Location */}
            <div className="space-y-4">
              <div>
                <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                  {vi ? 'Việc làm theo lĩnh vực' : 'By industry'}
                </p>
                <div className="space-y-1">
                  {topIndustries.map((ind) => (
                    <Link
                      key={ind.id}
                      href={`/${locale}/jobs?industryId=${ind.id}`}
                      prefetch={false}
                      onClick={() => setOpen(false)}
                      className="block truncate rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#1f2937] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      {vi ? `Việc làm ${ind.name}` : ind.name}
                    </Link>
                  ))}
                </div>
              </div>

              {topLocations.length > 0 && (
                <div className="border-t border-[#eef2f0] pt-3.5">
                  <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                    {vi ? 'Theo địa điểm' : 'By location'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {topLocations.map((loc) => (
                      <Link
                        key={loc.id}
                        href={`/${locale}/jobs?locationId=${loc.id}`}
                        prefetch={false}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1 text-xs font-medium text-[#334155] transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        <MapPin size={12} className="text-emerald-700" />
                        <span>{loc.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
