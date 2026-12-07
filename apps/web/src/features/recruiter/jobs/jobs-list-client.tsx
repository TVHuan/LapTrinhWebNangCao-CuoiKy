'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { JobStatus } from '@ltwnc/shared/client';

import { FilterBar } from '@/components/backoffice/filter-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { StatusBadge } from '@/components/ui/status-badge';
import enRecruiter from '@/messages/en/recruiter.json';
import enUi from '@/messages/en/ui.json';
import viRecruiter from '@/messages/vi/recruiter.json';
import viUi from '@/messages/vi/ui.json';

import {
  closeRecruiterJobAction,
  deleteRecruiterJobAction,
  reopenRecruiterJobAction,
} from './actions';

import type { DataTableColumn } from '@/components/ui/data-table';
import type { Locale, Paginated, RecruiterJobListItem } from '@ltwnc/shared';

export interface JobsListClientProps {
  locale: Locale;
  data: Paginated<RecruiterJobListItem>;
  activeStatus?: JobStatus;
}

export function JobsListClient({ locale, data, activeStatus }: JobsListClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const msg = locale === 'en' ? enRecruiter : viRecruiter;
  const ui = locale === 'en' ? enUi : viUi;

  const [deleteTarget, setDeleteTarget] = useState<RecruiterJobListItem | null>(null);
  const [reopenTarget, setReopenTarget] = useState<RecruiterJobListItem | null>(null);
  const [reopenExpiresAt, setReopenExpiresAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [closingId, setClosingId] = useState<string | null>(null);
  const [isNavigating, startTransition] = useTransition();

  const tabs: Array<{ key: string; label: string; status?: JobStatus }> = [
    { key: 'all', label: msg.jobs.tabs.all },
    { key: JobStatus.DRAFT, label: msg.jobs.tabs.DRAFT, status: JobStatus.DRAFT },
    { key: JobStatus.PUBLISHED, label: msg.jobs.tabs.PUBLISHED, status: JobStatus.PUBLISHED },
    { key: JobStatus.CLOSED, label: msg.jobs.tabs.CLOSED, status: JobStatus.CLOSED },
  ];

  function selectTab(status?: JobStatus) {
    if (status === activeStatus) return;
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

  async function handleCloseJob(job: RecruiterJobListItem) {
    if (busy) return;
    setClosingId(job.id);
    setBusy(true);
    const res = await closeRecruiterJobAction(locale, job.id);
    setClosingId(null);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setBusy(true);
    const res = await deleteRecruiterJobAction(locale, deleteTarget.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    setDeleteTarget(null);
  }

  async function handleReopenConfirm() {
    if (!reopenTarget || !reopenExpiresAt) return;
    setBusy(true);
    const iso = new Date(reopenExpiresAt).toISOString();
    const res = await reopenRecruiterJobAction(locale, reopenTarget.id, { expiresAt: iso });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    setReopenTarget(null);
    setReopenExpiresAt('');
  }

  const columns: DataTableColumn<RecruiterJobListItem>[] = [
    {
      key: 'title',
      header: msg.jobs.title,
      render: (row) => (
        <div className="space-y-1">
          <Link
            href={`/${locale}/recruiter/jobs/${row.id}/edit`}
            className="font-medium text-[#087f6b] hover:underline"
          >
            {row.title}
          </Link>
          <div className="flex flex-wrap gap-1">
            {row.hasEnglish && <Badge tone="info">EN</Badge>}
            {row.isHidden && <Badge tone="danger">{msg.jobs.hiddenBadge}</Badge>}
          </div>
        </div>
      ),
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
      key: 'expiresAt',
      header: msg.jobs.expiresAt,
      render: (row) =>
        row.expiresAt
          ? new Date(row.expiresAt).toLocaleDateString(locale === 'en' ? 'en-US' : 'vi-VN')
          : '—',
    },
    {
      key: 'actions',
      header: ui.actions,
      render: (row) => (
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/${locale}/recruiter/jobs/${row.id}/applications`}
            className="inline-flex items-center rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            {msg.jobs.actions.applications}
          </Link>
          {row.status === JobStatus.PUBLISHED && (
            <Button
              size="sm"
              variant="outline"
              loading={closingId === row.id}
              disabled={busy}
              onClick={() => handleCloseJob(row)}
            >
              {msg.jobs.actions.close}
            </Button>
          )}
          {row.status === JobStatus.CLOSED && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => setReopenTarget(row)}
            >
              {msg.jobs.actions.reopen}
            </Button>
          )}
          {row.status === JobStatus.DRAFT && (
            <Button size="sm" variant="danger" disabled={busy} onClick={() => setDeleteTarget(row)}>
              {msg.jobs.actions.delete}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{msg.jobs.title}</h1>
        <Link
          href={`/${locale}/recruiter/jobs/new`}
          className="inline-flex items-center rounded-lg bg-[#087f6b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066956]"
        >
          {msg.jobs.create}
        </Link>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={msg.jobs.title}>
        {tabs.map((tab) => {
          const isActive = (tab.status ?? undefined) === activeStatus;
          return (
            <Button
              key={tab.key}
              role="tab"
              aria-selected={isActive}
              size="sm"
              variant={isActive ? 'primary' : 'outline'}
              onClick={() => selectTab(tab.status)}
            >
              {tab.label}
            </Button>
          );
        })}
      </div>

      <FilterBar searchPlaceholder={ui.search} submitLabel={ui.filter} resetLabel={ui.reset} />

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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={msg.jobs.deleteConfirmTitle}
        description={msg.jobs.deleteConfirmDesc}
        confirmLabel={ui.confirm}
        cancelLabel={ui.cancel}
        destructive
        loading={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />

      <ConfirmDialog
        open={Boolean(reopenTarget)}
        title={msg.jobs.reopenTitle}
        description={msg.jobs.reopenDesc}
        confirmLabel={msg.jobs.actions.reopen}
        cancelLabel={ui.cancel}
        loading={busy}
        onCancel={() => {
          setReopenTarget(null);
          setReopenExpiresAt('');
        }}
        onConfirm={handleReopenConfirm}
      >
        <DateTimePicker
          label={msg.jobs.expiresAt}
          value={reopenExpiresAt}
          onChange={setReopenExpiresAt}
          locale={locale}
        />
      </ConfirmDialog>
    </div>
  );
}
