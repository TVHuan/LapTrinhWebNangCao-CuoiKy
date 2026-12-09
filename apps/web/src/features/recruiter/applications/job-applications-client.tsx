'use client';

import { Briefcase, Calendar, FileText, Mail, Search, Users } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ApplicationStatus } from '@ltwnc/shared/client';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import enRecruiter from '@/messages/en/recruiter.json';
import enUi from '@/messages/en/ui.json';
import viRecruiter from '@/messages/vi/recruiter.json';
import viUi from '@/messages/vi/ui.json';

import type { DataTableColumn } from '@/components/ui/data-table';
import type { Locale, Paginated, RecruiterApplicationListItem } from '@ltwnc/shared';
import { formatDate } from '@/lib/format-date';

type Row = RecruiterApplicationListItem & { job?: { id: string; title: string } };

export interface JobApplicationsClientProps {
  locale: Locale;
  /** Trang đơn của một tin: tên tin hiện dưới tiêu đề. Bỏ trống ở trang mọi đơn của công ty. */
  jobTitle?: string;
  data: Paginated<Row>;
  activeStatus?: ApplicationStatus;
  /** Trang mọi đơn: lọc theo tin, tìm theo tên/email, có cột tin. */
  companyWide?: {
    jobs: { value: string; label: string }[];
    activeJobId?: string;
    keyword?: string;
  };
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function JobApplicationsClient({
  locale,
  jobTitle,
  data,
  activeStatus,
  companyWide,
}: JobApplicationsClientProps) {
  const [keyword, setKeyword] = useState(companyWide?.keyword ?? '');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const msg = locale === 'en' ? enRecruiter : viRecruiter;
  const ui = locale === 'en' ? enUi : viUi;
  const [isNavigating, startTransition] = useTransition();

  function setParam(name: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    if (value) params.set(name, value);
    else params.delete(name);
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function setStatusFilter(status: string) {
    if (status === (activeStatus ?? '')) return;
    setParam('status', status);
  }

  function changePage(nextPage: number) {
    if (nextPage === data.meta.page) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    startTransition(() => router.push(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  const columns: DataTableColumn<Row>[] = [
    {
      key: 'candidate',
      header: msg.table.candidate,
      render: (row) => (
        <div className="flex items-start gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ecf3ef] text-xs font-bold text-[#0f5d4e]"
            aria-hidden="true"
          >
            {getInitials(row.candidate.name)}
          </div>
          <div className="min-w-0 space-y-0.5">
            <Link
              href={`/${locale}/recruiter/applications/${row.id}`}
              className="font-semibold text-[#172c29] transition hover:text-[#0f5d4e] hover:underline"
            >
              {row.candidate.name}
            </Link>
            <div className="flex items-center gap-1.5 text-xs text-[#546b61]">
              <Mail className="h-3.5 w-3.5 shrink-0 text-[#62736f]" />
              <span className="truncate">{row.candidate.email}</span>
            </div>
            {row.candidate.headline && (
              <p className="line-clamp-2 max-w-[220px] text-xs xl:max-w-[260px] text-[#52675c]">
                {row.candidate.headline}
              </p>
            )}
            {companyWide && (
              // Màn hẹp ẩn cột CV: tên tệp hiện ngay dưới ứng viên để bảng không cuộn ngang.
              <p className="flex items-center gap-1 text-xs text-[#546b61] xl:hidden">
                <FileText className="h-3.5 w-3.5 shrink-0 text-[#0f5d4e]" />
                <span className="max-w-[200px] truncate">{row.cv.originalName}</span>
              </p>
            )}
          </div>
        </div>
      ),
    },
    ...(companyWide
      ? [
          {
            key: 'job',
            header: msg.table.job,
            render: (row: Row) => (
              <span className="inline-flex max-w-[170px] items-center gap-1.5 text-sm text-[#172c29] xl:max-w-[260px]">
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#0f5d4e]" />
                <span className="truncate">{row.job?.title}</span>
              </span>
            ),
          },
        ]
      : []),
    {
      key: 'cv',
      header: msg.table.cv,
      className: companyWide ? 'hidden xl:table-cell' : undefined,
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#f3f6f4] px-2.5 py-1 text-xs font-medium text-[#172c29]">
          <FileText className="h-3.5 w-3.5 shrink-0 text-[#0f5d4e]" />
          <span className="max-w-[220px] truncate">{row.cv.originalName}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: msg.table.status,
      className: 'whitespace-nowrap',
      render: (row) => (
        <StatusBadge
          status={row.status}
          label={msg.statuses[row.status as keyof typeof msg.statuses]}
        />
      ),
    },
    {
      key: 'submittedAt',
      header: msg.table.submitted,
      className: 'whitespace-nowrap',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#546b61]">
          <Calendar className="h-3.5 w-3.5 text-[#62736f]" />
          {formatDate(row.submittedAt, locale)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ecf3ef] text-[#0f5d4e]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#172c29]">
                {companyWide ? msg.applications.allTitle : msg.applications.title}
              </h1>
              <Badge tone="info">
                {data.meta.total} {locale === 'en' ? 'applications' : 'đơn'}
              </Badge>
            </div>
            <p className="mt-1 text-sm font-medium text-[#546b61]">
              {jobTitle ?? msg.applications.allSubtitle}
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto">
          {companyWide && (
            <>
              <form
                role="search"
                className="w-full sm:w-64"
                onSubmit={(event) => {
                  event.preventDefault();
                  setParam('keyword', keyword.trim());
                }}
              >
                <Input
                  label={msg.applications.searchLabel}
                  placeholder={msg.applications.searchPlaceholder}
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  type="search"
                  enterKeyHint="search"
                />
                <button type="submit" className="sr-only">
                  <Search aria-hidden />
                  {msg.applications.searchLabel}
                </button>
              </form>
              <div className="w-full sm:w-64">
                <Select
                  label={msg.table.job}
                  placeholder={msg.table.all}
                  value={companyWide.activeJobId ?? ''}
                  onValueChange={(value) => {
                    if (value !== (companyWide.activeJobId ?? '')) setParam('jobId', value);
                  }}
                  options={companyWide.jobs}
                />
              </div>
            </>
          )}
          <div className="w-full sm:w-56">
            <Select
              label={msg.table.status}
              placeholder={msg.jobs.tabs.all}
              value={activeStatus ?? ''}
              onValueChange={setStatusFilter}
              options={Object.values(ApplicationStatus).map((status) => ({
                value: status,
                label: msg.statuses[status as keyof typeof msg.statuses],
              }))}
            />
          </div>
        </div>
      </div>

      <DataTable
        refreshing={isNavigating}
        columns={columns}
        rows={data.data}
        getRowKey={(row) => row.id}
        emptyTitle={ui.empty}
        pagination={{
          page: data.meta.page,
          limit: data.meta.limit,
          totalPages: data.meta.totalPages,
          onPageChange: changePage,
          labels: {
            previous: ui.previous,
            next: ui.next,
            page: (p, total) =>
              ui.pageOf.replace('{page}', String(p)).replace('{total}', String(total)),
          },
        }}
      />
    </div>
  );
}
