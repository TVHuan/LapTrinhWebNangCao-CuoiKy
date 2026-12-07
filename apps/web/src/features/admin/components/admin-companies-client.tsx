'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { CompanyStatus } from '@ltwnc/shared/client';

import { FilterBar } from '@/components/backoffice/filter-bar';
import { MarkdownPreview } from '@/components/backoffice/markdown-preview';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/modal';
import { StatusBadge } from '@/components/ui/status-badge';
import { Textarea } from '@/components/ui/textarea';
import enAdmin from '@/messages/en/admin.json';
import enRecruiter from '@/messages/en/recruiter.json';
import enUi from '@/messages/en/ui.json';
import viAdmin from '@/messages/vi/admin.json';
import viRecruiter from '@/messages/vi/recruiter.json';
import viUi from '@/messages/vi/ui.json';

import { approveAdminCompanyAction, rejectAdminCompanyAction } from '../actions';

import type { DataTableColumn } from '@/components/ui/data-table';
import type { AdminCompany, Locale, Paginated } from '@ltwnc/shared';

export interface AdminCompaniesClientProps {
  locale: Locale;
  data: Paginated<AdminCompany>;
}

export function AdminCompaniesClient({ locale, data }: AdminCompaniesClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const msg = locale === 'en' ? enAdmin : viAdmin;
  const statuses = (locale === 'en' ? enRecruiter : viRecruiter).statuses;
  const ui = locale === 'en' ? enUi : viUi;

  const [detailTarget, setDetailTarget] = useState<AdminCompany | null>(null);
  const [approveTarget, setApproveTarget] = useState<AdminCompany | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminCompany | null>(null);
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

  async function handleApprove() {
    if (!approveTarget) return;
    setBusy(true);
    const res = await approveAdminCompanyAction(locale, approveTarget.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    setApproveTarget(null);
    toast.success(msg.toasts.approved);
  }

  async function handleReject() {
    if (!rejectTarget) return;
    if (reason.trim().length < 5) {
      setReasonError(msg.reasonTooShort);
      return;
    }
    setReasonError(null);
    setBusy(true);
    const res = await rejectAdminCompanyAction(locale, rejectTarget.id, reason.trim());
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    setRejectTarget(null);
    setReason('');
    toast.success(msg.toasts.rejected);
  }

  const columns: DataTableColumn<AdminCompany>[] = [
    {
      key: 'name',
      header: msg.table.company,
      render: (row) => (
        <div>
          <button
            type="button"
            onClick={() => setDetailTarget(row)}
            className="text-left font-medium text-[#087f6b] hover:underline"
          >
            {row.translations.vi.name}
          </button>
          <p className="text-xs text-slate-500">
            {row.owner.name} ({row.owner.email})
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: msg.table.status,
      render: (row) => (
        <div className="space-y-1">
          <StatusBadge status={row.status} label={statuses[row.status as keyof typeof statuses]} />
          {row.rejectReason && <p className="max-w-xs text-xs text-red-600">{row.rejectReason}</p>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: ui.actions,
      render: (row) => (
        <div className="flex flex-wrap gap-2">
          {row.status !== CompanyStatus.APPROVED && (
            <Button size="sm" onClick={() => setApproveTarget(row)}>
              {msg.companies.approve}
            </Button>
          )}
          {row.status !== CompanyStatus.REJECTED && (
            <Button size="sm" variant="danger" onClick={() => setRejectTarget(row)}>
              {msg.companies.reject}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{msg.companies.title}</h1>

      <FilterBar
        searchPlaceholder={ui.search}
        submitLabel={ui.filter}
        resetLabel={ui.reset}
        selects={[
          {
            key: 'status',
            label: msg.table.status,
            placeholder: msg.table.all,
            options: Object.values(CompanyStatus).map((status) => ({
              value: status,
              label: statuses[status as keyof typeof statuses],
            })),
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

      <Modal.Root
        open={Boolean(detailTarget)}
        onOpenChange={(open) => !open && setDetailTarget(null)}
      >
        <Modal.Content>
          <Modal.Title>{detailTarget?.translations.vi.name}</Modal.Title>
          {detailTarget && (
            <div className="space-y-3 text-sm">
              <p>
                <strong>Owner:</strong> {detailTarget.owner.name} ({detailTarget.owner.email})
              </p>
              {detailTarget.website && (
                <p>
                  <strong>Website:</strong> {detailTarget.website}
                </p>
              )}
              {detailTarget.address && (
                <p>
                  <strong>Address:</strong> {detailTarget.address}
                </p>
              )}
              <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <MarkdownPreview content={detailTarget.translations.vi.description} emptyText="—" />
              </div>
              {detailTarget.translations.en && (
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <p className="mb-1 text-xs font-semibold">
                    EN: {detailTarget.translations.en.name}
                  </p>
                  <MarkdownPreview
                    content={detailTarget.translations.en.description}
                    emptyText="—"
                  />
                </div>
              )}
              <div className="flex justify-end pt-2">
                <Modal.Close>{ui.close}</Modal.Close>
              </div>
            </div>
          )}
        </Modal.Content>
      </Modal.Root>

      <ConfirmDialog
        open={Boolean(approveTarget)}
        title={msg.companies.approveConfirmTitle}
        description={msg.companies.approveConfirmDesc}
        confirmLabel={msg.companies.approve}
        cancelLabel={ui.cancel}
        loading={busy}
        onCancel={() => setApproveTarget(null)}
        onConfirm={handleApprove}
      />

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title={msg.companies.rejectTitle}
        description={msg.companies.rejectDesc}
        confirmLabel={msg.companies.reject}
        cancelLabel={ui.cancel}
        destructive
        loading={busy}
        onCancel={() => {
          setRejectTarget(null);
          setReason('');
          setReasonError(null);
        }}
        onConfirm={handleReject}
      >
        <Textarea
          label={msg.companies.reasonLabel}
          rows={3}
          value={reason}
          error={reasonError ?? undefined}
          onChange={(event) => {
            setReason(event.target.value);
            if (reasonError) setReasonError(null);
          }}
        />
      </ConfirmDialog>
    </div>
  );
}
