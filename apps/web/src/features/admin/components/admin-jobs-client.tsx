'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { JobStatus } from '@ltwnc/shared/client';

import { FilterBar } from '@/components/backoffice/filter-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Textarea } from '@/components/ui/textarea';
import enAdmin from '@/messages/en/admin.json';
import enRecruiter from '@/messages/en/recruiter.json';
import enUi from '@/messages/en/ui.json';
import viAdmin from '@/messages/vi/admin.json';
import viRecruiter from '@/messages/vi/recruiter.json';
import viUi from '@/messages/vi/ui.json';

import { hideAdminJobAction, unhideAdminJobAction } from '../actions';

import type { DataTableColumn } from '@/components/ui/data-table';
import type { AdminJob, Locale, Paginated } from '@ltwnc/shared';

export interface AdminJobsClientProps {
  locale: Locale;
  data: Paginated<AdminJob>;
}

export function AdminJobsClient({ locale, data }: AdminJobsClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const msg = locale === 'en' ? enAdmin : viAdmin;
  const recruiterMsg = locale === 'en' ? enRecruiter : viRecruiter;
  const ui = locale === 'en' ? enUi : viUi;

  const [hideTarget, setHideTarget] = useState<AdminJob | null>(null);
  const [unhideTarget, setUnhideTarget] = useState<AdminJob | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isNavigating, startTransition] = useTransition();

  function changePage(nextPage: number) {
    if (nextPage === data.meta.page) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    startTransition(() => router.push(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  async function handleHide() {
    if (!hideTarget) return;
    if (reason.trim().length < 5) {
      setReasonError(msg.reasonTooShort);
      return;
    }
    setReasonError(null);
    setBusy(true);
    const res = await hideAdminJobAction(locale, hideTarget.id, reason.trim());
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    setHideTarget(null);
    setReason('');
    toast.success(msg.toasts.hidden);
  }

  async function handleUnhide() {
    if (!unhideTarget) return;
    setBusy(true);
    const res = await unhideAdminJobAction(locale, unhideTarget.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    setUnhideTarget(null);
    toast.success(msg.toasts.unhidden);
  }

  const columns: DataTableColumn<AdminJob>[] = [
    {
      key: 'title',
      header: msg.table.job,
      render: (row) => (
        <div>
          <p className="font-medium">{row.title}</p>
          {row.titleEn && <p className="text-xs text-slate-500">{row.titleEn}</p>}
          <p className="text-xs text-slate-600 dark:text-slate-400">{row.company.name}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: msg.table.statusVisibility,
      render: (row) => (
        <div className="space-y-1">
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge
              status={row.status}
              label={recruiterMsg.statuses[row.status as keyof typeof recruiterMsg.statuses]}
            />
            {row.isHidden && <Badge tone="danger">{recruiterMsg.jobs.hiddenBadge}</Badge>}
          </div>
          {row.hiddenReason && <p className="max-w-xs text-xs text-red-600">{row.hiddenReason}</p>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: ui.actions,
      render: (row) =>
        row.isHidden ? (
          <Button size="sm" variant="outline" onClick={() => setUnhideTarget(row)}>
            {msg.jobs.unhide}
          </Button>
        ) : (
          <Button size="sm" variant="danger" onClick={() => setHideTarget(row)}>
            {msg.jobs.hide}
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{msg.jobs.title}</h1>

      <FilterBar
        searchPlaceholder={ui.search}
        submitLabel={ui.filter}
        resetLabel={ui.reset}
        selects={[
          {
            key: 'status',
            label: msg.table.status,
            placeholder: msg.table.all,
            options: Object.values(JobStatus).map((status) => ({
              value: status,
              label: recruiterMsg.statuses[status as keyof typeof recruiterMsg.statuses],
            })),
          },
          {
            key: 'hidden',
            label: msg.table.visibility,
            placeholder: msg.jobs.allVisibility,
            options: [{ value: 'true', label: msg.jobs.hiddenOnly }],
          },
        ]}
      />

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
        open={Boolean(hideTarget)}
        title={msg.jobs.hideTitle}
        description={msg.jobs.hideDesc}
        confirmLabel={msg.jobs.hide}
        cancelLabel={ui.cancel}
        destructive
        loading={busy}
        onCancel={() => {
          setHideTarget(null);
          setReason('');
          setReasonError(null);
        }}
        onConfirm={handleHide}
      >
        <Textarea
          label={msg.jobs.reasonLabel}
          rows={3}
          value={reason}
          error={reasonError ?? undefined}
          onChange={(event) => {
            setReason(event.target.value);
            if (reasonError) setReasonError(null);
          }}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(unhideTarget)}
        title={msg.jobs.unhideConfirmTitle}
        description={msg.jobs.unhideConfirmDesc}
        confirmLabel={msg.jobs.unhide}
        cancelLabel={ui.cancel}
        loading={busy}
        onCancel={() => setUnhideTarget(null)}
        onConfirm={handleUnhide}
      />
    </div>
  );
}
