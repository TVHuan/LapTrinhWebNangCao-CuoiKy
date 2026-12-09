'use client';

import { Briefcase, Calendar, Pencil, Plus, RotateCcw, Trash2, Users, XCircle } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { JobStatus } from '@ltwnc/shared/client';

import { FilterBar } from '@/components/backoffice/filter-bar';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { StatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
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
import { formatDate } from '@/lib/format-date';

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
  const [closeTarget, setCloseTarget] = useState<RecruiterJobListItem | null>(null);
  const minDeadline = new Date();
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
    setCloseTarget(null);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    toast.success(msg.jobs.toasts.closed);
  }

  /** Mở lại: hạn cũ còn ở tương lai thì giữ, không thì gợi ý 30 ngày tới (cuối ngày). */
  function openReopen(job: RecruiterJobListItem) {
    const old = job.expiresAt ? new Date(job.expiresAt) : null;
    const suggested =
      old && old.getTime() > Date.now()
        ? old
        : (() => {
            const date = new Date();
            date.setDate(date.getDate() + 30);
            date.setHours(23, 59, 0, 0);
            return date;
          })();
    const pad = (n: number) => String(n).padStart(2, '0');
    setReopenExpiresAt(
      `${suggested.getFullYear()}-${pad(suggested.getMonth() + 1)}-${pad(suggested.getDate())}T${pad(suggested.getHours())}:${pad(suggested.getMinutes())}`,
    );
    setReopenTarget(job);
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
    toast.success(msg.jobs.toasts.reopened);
  }

  const columns: DataTableColumn<RecruiterJobListItem>[] = [
    {
      key: 'title',
      header: msg.jobs.columnTitle,
      render: (row) => (
        <div className="space-y-1">
          <Link
            href={`/${locale}/recruiter/jobs/${row.id}/edit`}
            className="font-semibold text-[#172c29] transition hover:text-[#0f5d4e] hover:underline"
          >
            {row.title}
          </Link>
          <div className="flex flex-wrap gap-1.5">
            {row.hasEnglish && <Badge tone="info">EN</Badge>}
            {row.isHidden && <Badge tone="danger">{msg.jobs.hiddenBadge}</Badge>}
          </div>
        </div>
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
      key: 'expiresAt',
      header: msg.jobs.expiresAt,
      className: 'whitespace-nowrap',
      render: (row) =>
        row.expiresAt ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#546b61]">
            <Calendar className="h-3.5 w-3.5 text-[#62736f]" />
            {formatDate(row.expiresAt, locale)}
          </span>
        ) : (
          <span className="text-xs text-[#62736f]">—</span>
        ),
    },
    {
      key: 'actions',
      header: ui.actions,
      className: 'text-right whitespace-nowrap',
      render: (row) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          <Link
            href={`/${locale}/recruiter/jobs/${row.id}/applications`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <Users className="h-3.5 w-3.5" />
            {msg.jobs.actions.applications}
          </Link>
          <Link
            href={`/${locale}/recruiter/jobs/${row.id}/edit`}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <Pencil className="h-3.5 w-3.5" />
            {locale === 'en' ? 'Edit' : 'Sửa'}
          </Link>
          {row.status === JobStatus.PUBLISHED && (
            <Button
              size="sm"
              variant="outline"
              loading={closingId === row.id}
              disabled={busy}
              onClick={() => setCloseTarget(row)}
            >
              <XCircle className="h-3.5 w-3.5" />
              {msg.jobs.actions.close}
            </Button>
          )}
          {row.status === JobStatus.CLOSED && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => openReopen(row)}>
              <RotateCcw className="h-3.5 w-3.5" />
              {msg.jobs.actions.reopen}
            </Button>
          )}
          {row.status === JobStatus.DRAFT && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              className="border-red-200 !text-red-700 hover:border-red-300 hover:bg-red-50 hover:!text-red-800"
              onClick={() => setDeleteTarget(row)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {msg.jobs.actions.delete}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ecf3ef] text-[#0f5d4e]">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#172c29]">{msg.jobs.title}</h1>
              <Badge tone="info">
                {data.meta.total} {locale === 'en' ? 'jobs' : 'tin'}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-[#546b61]">
              {locale === 'en'
                ? 'Create, edit, publish, and track applications across your internship postings.'
                : 'Tạo mới, chỉnh sửa, đóng/mở lại và theo dõi ứng viên theo từng tin tuyển dụng.'}
            </p>
          </div>
        </div>
        <Link
          href={`/${locale}/recruiter/jobs/new`}
          className={buttonVariants({ variant: 'primary' })}
        >
          <Plus className="h-4 w-4" />
          {msg.jobs.create}
        </Link>
      </div>

      <div
        role="tablist"
        aria-label={msg.jobs.title}
        className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[#e1e9e5] bg-[#f7faf8] p-1.5"
      >
        {tabs.map((tab) => {
          const isActive = (tab.status ?? undefined) === activeStatus;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(tab.status)}
              className={cn(
                'rounded-lg px-3.5 py-2 text-sm font-semibold transition',
                'focus-visible:ring-2 focus-visible:ring-[#2f8a74] focus-visible:outline-none',
                isActive
                  ? 'bg-[#0f5d4e] text-white shadow-xs'
                  : 'text-[#52675c] hover:bg-white hover:text-[#172c29]',
              )}
            >
              {tab.label}
            </button>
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
          minDate={minDeadline}
          hint={msg.jobs.reopenPrefillHint}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(closeTarget)}
        title={msg.jobs.closeConfirmTitle}
        description={msg.jobs.closeConfirmDesc.replace('{title}', closeTarget?.title ?? '')}
        confirmLabel={msg.jobs.actions.close}
        cancelLabel={ui.cancel}
        destructive
        loading={busy}
        onCancel={() => setCloseTarget(null)}
        onConfirm={() => closeTarget && void handleCloseJob(closeTarget)}
      />
    </div>
  );
}
