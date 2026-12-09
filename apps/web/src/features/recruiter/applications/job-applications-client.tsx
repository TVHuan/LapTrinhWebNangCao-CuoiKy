'use client';

import { Calendar, FileText, Mail, Users } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

import { ApplicationStatus } from '@ltwnc/shared/client';

import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/ui/data-table';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import enRecruiter from '@/messages/en/recruiter.json';
import enUi from '@/messages/en/ui.json';
import viRecruiter from '@/messages/vi/recruiter.json';
import viUi from '@/messages/vi/ui.json';

import type { DataTableColumn } from '@/components/ui/data-table';
import type { Locale, Paginated, RecruiterApplicationListItem } from '@ltwnc/shared';

export interface JobApplicationsClientProps {
  locale: Locale;
  jobTitle: string;
  data: Paginated<RecruiterApplicationListItem>;
  activeStatus?: ApplicationStatus;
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
}: JobApplicationsClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const msg = locale === 'en' ? enRecruiter : viRecruiter;
  const ui = locale === 'en' ? enUi : viUi;
  const [isNavigating, startTransition] = useTransition();

  function setStatusFilter(status: string) {
    if (status === (activeStatus ?? '')) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    if (status) {
      params.set('status', status);
    } else {
      params.delete('status');
    }
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function changePage(nextPage: number) {
    if (nextPage === data.meta.page) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    startTransition(() => router.push(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  const columns: DataTableColumn<RecruiterApplicationListItem>[] = [
    {
      key: 'candidate',
      header: msg.table.candidate,
      render: (row) => (
        <div className="flex items-start gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e9f4ed] text-xs font-bold text-[#087f6b]"
            aria-hidden="true"
          >
            {getInitials(row.candidate.name)}
          </div>
          <div className="min-w-0 space-y-0.5">
            <Link
              href={`/${locale}/recruiter/applications/${row.id}`}
              className="font-semibold text-[#172c29] transition hover:text-[#087f6b] hover:underline"
            >
              {row.candidate.name}
            </Link>
            <div className="flex items-center gap-1.5 text-xs text-[#546b61]">
              <Mail className="h-3.5 w-3.5 shrink-0 text-[#62736f]" />
              <span className="truncate">{row.candidate.email}</span>
            </div>
            {row.candidate.headline && (
              <p className="text-xs text-[#52675c]">{row.candidate.headline}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'cv',
      header: msg.table.cv,
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#f3f6f4] px-2.5 py-1 text-xs font-medium text-[#172c29]">
          <FileText className="h-3.5 w-3.5 shrink-0 text-[#087f6b]" />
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
          {new Date(row.submittedAt).toLocaleDateString(locale === 'en' ? 'en-US' : 'vi-VN')}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf7f3] text-[#087f6b]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#172c29]">
                {msg.applications.title}
              </h1>
              <Badge tone="info">
                {data.meta.total} {locale === 'en' ? 'applications' : 'đơn'}
              </Badge>
            </div>
            <p className="mt-1 text-sm font-medium text-[#546b61]">{jobTitle}</p>
          </div>
        </div>

        <div className="w-56">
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
