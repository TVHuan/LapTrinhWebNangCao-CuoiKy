'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

import { ApplicationStatus } from '@ltwnc/shared/client';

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
        <div>
          <Link
            href={`/${locale}/recruiter/applications/${row.id}`}
            className="font-medium text-[#087f6b] hover:underline"
          >
            {row.candidate.name}
          </Link>
          <p className="text-xs text-slate-500">{row.candidate.email}</p>
          {row.candidate.headline && (
            <p className="text-xs text-slate-600 dark:text-slate-400">{row.candidate.headline}</p>
          )}
        </div>
      ),
    },
    {
      key: 'cv',
      header: msg.table.cv,
      render: (row) => <span className="text-xs">{row.cv.originalName}</span>,
    },
    {
      key: 'status',
      header: msg.table.status,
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
      render: (row) =>
        new Date(row.submittedAt).toLocaleDateString(locale === 'en' ? 'en-US' : 'vi-VN'),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{msg.applications.title}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{jobTitle}</p>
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
