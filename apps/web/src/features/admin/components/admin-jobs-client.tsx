'use client';

import { Briefcase, Building2, ExternalLink, Eye, EyeOff } from 'lucide-react';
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
        <div className="space-y-0.5">
          {row.status === JobStatus.PUBLISHED && !row.isHidden ? (
            // Xem trang công khai trước khi quyết định ẩn; slug nào cũng được, trang tự chuyển về slug chuẩn.
            <a
              href={`/${locale}/jobs/tin-${row.shortId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#172c29] hover:text-[#0f5d4e] hover:underline"
              title={
                locale === 'en' ? 'Open public page in a new tab' : 'Mở trang công khai ở tab mới'
              }
            >
              {row.title}
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <p className="font-semibold text-[#172c29]">{row.title}</p>
          )}
          {row.titleEn && <p className="text-xs text-[#546b61]">{row.titleEn}</p>}
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#52675c]">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-[#0f5d4e]" />
            <span>{row.company.name}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: msg.table.statusVisibility,
      render: (row) => (
        <div className="space-y-1.5">
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge
              status={row.status}
              label={recruiterMsg.statuses[row.status as keyof typeof recruiterMsg.statuses]}
            />
            {row.isHidden && <Badge tone="danger">{recruiterMsg.jobs.hiddenBadge}</Badge>}
          </div>
          {row.hiddenReason && (
            <p className="max-w-xs rounded-md bg-red-50 px-2 py-1 text-xs text-red-700">
              {row.hiddenReason}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: ui.actions,
      className: 'text-right whitespace-nowrap',
      render: (row) => (
        <div className="flex justify-end">
          {row.isHidden ? (
            <Button size="sm" variant="outline" onClick={() => setUnhideTarget(row)}>
              <Eye className="h-3.5 w-3.5" />
              {msg.jobs.unhide}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="border-red-200 !text-red-700 hover:border-red-300 hover:bg-red-50 hover:!text-red-800"
              onClick={() => setHideTarget(row)}
            >
              <EyeOff className="h-3.5 w-3.5" />
              {msg.jobs.hide}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ecf3ef] text-[#0f5d4e]">
          <Briefcase className="h-5 w-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#172c29]">{msg.jobs.title}</h1>
            <Badge tone="info">
              {data.meta.total} {locale === 'en' ? 'jobs' : 'tin tuyển dụng'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[#546b61]">
            {locale === 'en'
              ? 'Monitor job postings across companies and hide or restore violating listings.'
              : 'Kiểm soát tin tuyển dụng trên toàn hệ thống, ẩn hoặc khôi phục các tin vi phạm.'}
          </p>
        </div>
      </div>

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
        description={
          <div className="space-y-1 text-[#546b61]">
            {hideTarget && <p className="font-semibold text-[#172c29]">{hideTarget.title}</p>}
            <p>{msg.jobs.hideDesc}</p>
          </div>
        }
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
        description={
          <div className="space-y-1 text-[#546b61]">
            {unhideTarget && <p className="font-semibold text-[#172c29]">{unhideTarget.title}</p>}
            <p>{msg.jobs.unhideConfirmDesc}</p>
          </div>
        }
        confirmLabel={msg.jobs.unhide}
        cancelLabel={ui.cancel}
        loading={busy}
        onCancel={() => setUnhideTarget(null)}
        onConfirm={handleUnhide}
      />
    </div>
  );
}
