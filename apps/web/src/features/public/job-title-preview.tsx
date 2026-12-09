'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Briefcase, Clock, MapPin } from 'lucide-react';
import type { PublicJobListItem } from '@ltwnc/shared/client';
import type { Locale } from '@/lib/routes';

interface JobPreviewPayload {
  descriptionHtml: string | null;
  description: string | null;
  requirementsHtml: string | null;
  quantity: number;
  address: string | null;
  expiresAt: string | null;
  isAcceptingApplications: boolean;
}

const previewCache = new Map<string, JobPreviewPayload>();

function remainingDaysLabel(expiresAt: string | null, locale: Locale): string | null {
  if (!expiresAt) return null;
  const diffMs = Date.parse(expiresAt) - Date.now();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (Number.isNaN(days)) return null;
  if (days <= 0) return locale === 'vi' ? 'Đã hết hạn' : 'Expired';
  return locale === 'vi' ? `Còn ${days} ngày` : `${days}d left`;
}

export function JobTitleWithPreview({
  job,
  locale,
  salaryText,
  workModeText,
}: {
  job: Pick<
    PublicJobListItem,
    'id' | 'slug' | 'locale' | 'title' | 'company' | 'location' | 'expiresAt' | 'skills'
  >;
  locale: Locale;
  salaryText: string;
  workModeText: string;
}) {
  const vi = locale === 'vi';
  const jobHref = `/${job.locale}/jobs/${job.slug}`;
  const applyHref = `${jobHref}?apply=1`;

  const anchorRef = useRef<HTMLDivElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [preview, setPreview] = useState<JobPreviewPayload | null>(
    () => previewCache.get(`${job.locale}:${job.slug}`) ?? null,
  );
  const [loading, setLoading] = useState(false);

  const clearTimers = () => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const computePosition = () => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popupW = 368;
    const popupH = 310;
    const gap = 6;

    // Đặt popup sát ngay dưới tiêu đề vừa hover (nếu gần đáy màn hình thì lật lên sát phía trên)
    let left = rect.left;
    if (left + popupW > window.innerWidth - 12) {
      left = window.innerWidth - popupW - 12;
    }
    if (left < 12) left = 12;

    let top = rect.bottom + gap;
    if (top + popupH > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popupH - gap);
    }

    setCoords({ top, left });
  };

  const loadPreview = () => {
    const key = `${job.locale}:${job.slug}`;
    const cached = previewCache.get(key);
    if (cached) {
      setPreview(cached);
      return;
    }
    setLoading(true);
    fetch(`/api/jobs/${encodeURIComponent(job.slug)}/preview?lang=${job.locale}`)
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as JobPreviewPayload;
        previewCache.set(key, data);
        setPreview(data);
      })
      .catch(() => {
        /* Fallback to basic info already on the card */
      })
      .finally(() => setLoading(false));
  };

  const handleEnter = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (open) return;
    openTimerRef.current = window.setTimeout(() => {
      computePosition();
      setOpen(true);
      loadPreview();
    }, 180);
  };

  const handleLeave = () => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 180);
  };

  const daysLeft = remainingDaysLabel(preview?.expiresAt ?? job.expiresAt, locale);

  return (
    <div ref={anchorRef} className="relative" onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      <Link className="job-title" href={jobHref}>
        <h3>{job.title}</h3>
      </Link>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-label={job.title}
            onMouseEnter={handleEnter}
            onMouseLeave={handleLeave}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 368,
              maxWidth: 'calc(100vw - 24px)',
              zIndex: 60,
            }}
            className="overflow-hidden rounded-2xl border border-[#dce4e0] bg-white shadow-[0_18px_42px_rgba(15,23,42,0.18)]"
          >
            {/* Compact Header */}
            <div className="flex items-start gap-3 border-b border-[#edf1ef] p-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#e2e8f0] bg-white p-1 text-xs font-bold text-[#0f5d4e]">
                {job.company.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={job.company.logoUrl} alt="" className="h-full w-full object-contain" />
                ) : (
                  job.company.name.slice(0, 2).toUpperCase()
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h4 className="line-clamp-2 text-[14px] font-bold leading-snug text-[#0f172a]">
                  {job.title}
                </h4>
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#64748b]">
                  {job.company.name}
                </p>
                <p className="mt-1 text-xs font-bold text-[#0f5d4e]">{salaryText}</p>
              </div>
            </div>

            {/* Meta Chips */}
            <div className="flex flex-wrap items-center gap-1.5 px-3.5 pt-2.5 text-[11px] text-[#334155]">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#f1f5f9] px-2 py-0.5">
                <MapPin size={11} className="text-[#64748b]" />
                {job.location?.name ?? (vi ? 'Từ xa' : 'Remote')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#f1f5f9] px-2 py-0.5">
                <Briefcase size={11} className="text-[#64748b]" />
                {workModeText}
              </span>
              {daysLeft && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#f1f5f9] px-2 py-0.5">
                  <Clock size={11} className="text-[#64748b]" />
                  {daysLeft}
                </span>
              )}
            </div>

            {/* Scrollable Compact Description */}
            <div className="max-h-[148px] overflow-y-auto px-3.5 py-2.5 text-xs leading-relaxed text-[#334155]">
              <div className="mb-1.5 flex items-center gap-1.5 font-bold text-[#0f172a]">
                <span className="inline-block h-3.5 w-[3px] rounded-full bg-[#0f5d4e]" />
                <span>{vi ? 'Mô tả công việc' : 'Job description'}</span>
              </div>

              {loading && !preview ? (
                <div className="space-y-1.5 py-1">
                  <div className="h-2.5 w-11/12 animate-pulse rounded bg-slate-100" />
                  <div className="h-2.5 w-9/12 animate-pulse rounded bg-slate-100" />
                  <div className="h-2.5 w-10/12 animate-pulse rounded bg-slate-100" />
                </div>
              ) : preview?.descriptionHtml ? (
                <div
                  className="prose prose-xs max-w-none text-xs leading-relaxed text-[#334155] [&_h1]:my-1 [&_h1]:text-xs [&_h1]:font-bold [&_h2]:my-1 [&_h2]:text-xs [&_h2]:font-bold [&_h3]:my-1 [&_h3]:text-xs [&_h3]:font-semibold [&_li]:my-0.5 [&_p]:my-1 [&_ul]:my-1 [&_ul]:pl-4"
                  dangerouslySetInnerHTML={{ __html: preview.descriptionHtml }}
                />
              ) : preview?.description ? (
                <p className="whitespace-pre-line">{preview.description}</p>
              ) : job.skills.length > 0 ? (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {job.skills.slice(0, 8).map((s) => (
                    <span
                      key={s.id}
                      className="rounded-full border border-[#dce4e0] bg-[#f8fafc] px-2 py-0.5 text-[11px]"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[#64748b]">
                  {vi
                    ? 'Xem trang chi tiết để đọc đầy đủ mô tả và yêu cầu.'
                    : 'View the job page for full description and requirements.'}
                </p>
              )}
            </div>

            {/* Compact Footer Actions */}
            <div className="flex items-center gap-2 border-t border-[#edf1ef] bg-[#fafaf7] px-3.5 py-2.5">
              <Link
                href={applyHref}
                onClick={() => setOpen(false)}
                className="inline-flex flex-[1.15] items-center justify-center rounded-lg bg-[#0f5d4e] px-3 py-1.5 text-xs font-bold !text-white transition-colors hover:bg-[#0f5d4e]"
              >
                {vi ? 'Ứng tuyển' : 'Apply'}
              </Link>
              <Link
                href={jobHref}
                onClick={() => setOpen(false)}
                className="inline-flex flex-[0.85] items-center justify-center rounded-lg border border-[#0f5d4e] bg-white px-3 py-1.5 text-xs font-bold !text-[#0f5d4e] transition-colors hover:bg-[#ecf3ef]"
              >
                {vi ? 'Xem chi tiết' : 'View details'}
              </Link>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
