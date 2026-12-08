'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Box,
  ChevronDown,
  Compass,
  FileCheck2,
  FilePlus2,
  FileText,
  GraduationCap,
  Layers,
  PenTool,
  Star,
  Upload,
} from 'lucide-react';
import type { Locale } from '@/lib/routes';

export function CvNavMenu({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const vi = locale === 'vi';
  const active = pathname.startsWith(`/${locale}/cv`) || pathname === `/${locale}/candidate/cvs`;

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

  const styleItems = [
    {
      href: `/${locale}/cv/templates?style=SIMPLE`,
      label: vi ? 'Mẫu CV Đơn giản' : 'Simple CV Templates',
      Icon: Box,
    },
    {
      href: `/${locale}/cv/templates?style=IMPRESSIVE`,
      label: vi ? 'Mẫu CV Ấn tượng' : 'Impressive CV Templates',
      Icon: Compass,
    },
    {
      href: `/${locale}/cv/templates?style=PROFESSIONAL`,
      label: vi ? 'Mẫu CV Chuyên nghiệp' : 'Professional CV Templates',
      Icon: Star,
    },
    {
      href: `/${locale}/cv/templates?style=HARVARD`,
      label: vi ? 'Mẫu CV Harvard' : 'Harvard CV Templates',
      Icon: GraduationCap,
    },
  ];

  const modeItems = [
    {
      href: `/${locale}/cv/templates?mode=canvas`,
      label: vi ? 'Tự tạo CV dạng Canvas' : 'Freeform Canvas Builder',
      Icon: PenTool,
    },
    {
      href: `/${locale}/cv/templates?style=MODERN`,
      label: vi ? 'Mẫu CV Hiện đại' : 'Modern CV Templates',
      Icon: Layers,
    },
    {
      href: `/${locale}/cv/templates?style=ATS`,
      label: vi ? 'Mẫu CV chuẩn ATS' : 'ATS-Friendly Templates',
      Icon: Award,
    },
  ];

  const actionItems = [
    {
      href: `/${locale}/cv`,
      label: vi ? 'Quản lý CV' : 'Manage CVs',
      desc: vi ? 'Xem, sửa, nhân bản & xuất PDF' : 'View, edit, duplicate & export PDF',
      Icon: FileText,
    },
    {
      href: `/${locale}/cv#upload`,
      label: vi ? 'Tải CV lên' : 'Upload PDF CV',
      desc: vi ? 'Tải sẵn CV PDF tối đa 5 MB' : 'Upload existing PDF up to 5 MB',
      Icon: Upload,
    },
    {
      href: `/${locale}/cv/templates`,
      label: vi ? 'Thư viện mẫu CV' : 'CV Template Gallery',
      desc: vi ? 'Chọn mẫu chuẩn 2026 & tùy biến' : 'Browse 2026 templates & customize',
      Icon: FilePlus2,
    },
    {
      href: `/${locale}/candidate/profile`,
      label: vi ? 'Đồng bộ từ Hồ sơ' : 'Sync from Profile',
      desc: vi ? 'Cập nhật hồ sơ ứng viên của bạn' : 'Keep your candidate profile ready',
      Icon: FileCheck2,
    },
  ];

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[15px] font-semibold transition-colors ${
          active || open
            ? 'bg-emerald-50/80 text-emerald-700'
            : 'text-[#212529] hover:bg-emerald-50/60 hover:text-emerald-700'
        }`}
      >
        <span>{vi ? 'Quản lý CV' : 'CV Studio'}</span>
        <ChevronDown
          size={15}
          className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 pt-2.5">
          <div className="grid w-[700px] max-w-[calc(100vw-32px)] grid-cols-[1.05fr_1fr] gap-6 rounded-2xl border border-[#e3e9e6] bg-white p-6 shadow-[0_18px_40px_rgba(15,23,42,0.12)]">
            <div className="space-y-4 border-r border-[#eef2f0] pr-5">
              <div>
                <Link
                  href={`/${locale}/cv/templates`}
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                >
                  {vi ? 'Mẫu CV theo style' : 'Templates by style'}
                  <ArrowRight size={13} />
                </Link>
                <div className="space-y-1">
                  {styleItems.map(({ href, label, Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      prefetch={false}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#1f2937] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <Icon size={16} className="shrink-0 text-emerald-700" />
                      <span>{label}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <Link
                  href={`/${locale}/cv/templates?mode=canvas`}
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                >
                  {vi ? 'Thiết kế tự do & Chuyên sâu' : 'Canvas & Specialized'}
                  <ArrowRight size={13} />
                </Link>
                <div className="space-y-1">
                  {modeItems.map(({ href, label, Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      prefetch={false}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#1f2937] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <Icon size={16} className="shrink-0 text-emerald-700" />
                      <span>{label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              {actionItems.map(({ href, label, desc, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-emerald-50/80"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#111827]">{label}</span>
                    <span className="block text-xs text-[#64748b]">{desc}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
