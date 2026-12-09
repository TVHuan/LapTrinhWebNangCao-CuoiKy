'use client';

import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Mail,
  MapPin,
  User,
  XCircle,
} from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { CompanyStatus } from '@ltwnc/shared/client';

import { FilterBar } from '@/components/backoffice/filter-bar';
import { MarkdownPreview } from '@/components/backoffice/markdown-preview';
import { Badge } from '@/components/ui/badge';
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
        <div className="flex items-start gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ecf3ef] text-[#0f5d4e]"
            aria-hidden="true"
          >
            <Building2 className="h-4 w-4" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <button
              type="button"
              onClick={() => setDetailTarget(row)}
              className="text-left font-semibold text-[#172c29] transition hover:text-[#0f5d4e] hover:underline"
            >
              {row.translations.vi.name}
            </button>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#546b61]">
              <span className="inline-flex items-center gap-1">
                <User className="h-3 w-3 text-[#62736f]" />
                {row.owner.name}
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3 w-3 text-[#62736f]" />
                {row.owner.email}
              </span>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: msg.table.status,
      render: (row) => (
        <div className="space-y-1.5">
          <StatusBadge status={row.status} label={statuses[row.status as keyof typeof statuses]} />
          {row.rejectReason && (
            <p className="max-w-xs rounded-md bg-red-50 px-2 py-1 text-xs text-red-700">
              {row.rejectReason}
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
        <div className="flex flex-wrap justify-end gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => setDetailTarget(row)}>
            <Eye className="h-3.5 w-3.5" />
            {locale === 'en' ? 'Details' : 'Chi tiết'}
          </Button>
          {row.status !== CompanyStatus.APPROVED && (
            <Button size="sm" onClick={() => setApproveTarget(row)}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {msg.companies.approve}
            </Button>
          )}
          {row.status !== CompanyStatus.REJECTED && (
            <Button
              size="sm"
              variant="outline"
              className="border-red-200 !text-red-700 hover:border-red-300 hover:bg-red-50 hover:!text-red-800"
              onClick={() => setRejectTarget(row)}
            >
              <XCircle className="h-3.5 w-3.5" />
              {msg.companies.reject}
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
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#172c29]">
              {msg.companies.title}
            </h1>
            <Badge tone="info">
              {data.meta.total} {locale === 'en' ? 'companies' : 'công ty'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[#546b61]">
            {locale === 'en'
              ? 'Review company profiles, verify details, and approve or revoke publishing rights.'
              : 'Kiểm tra hồ sơ doanh nghiệp, phê duyệt hoặc từ chối quyền đăng tin tuyển dụng.'}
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
        <Modal.Content className="max-w-2xl">
          <Modal.Title>{detailTarget?.translations.vi.name}</Modal.Title>
          {detailTarget && (
            <div className="space-y-4 text-sm text-[#172c29]">
              <div className="grid gap-2.5 rounded-xl border border-[#e1e9e5] bg-[#fafaf7] p-3.5 sm:grid-cols-2">
                <div className="flex items-center gap-2 text-[#546b61]">
                  <User className="h-4 w-4 shrink-0 text-[#0f5d4e]" />
                  <span>
                    <strong className="text-[#172c29]">{detailTarget.owner.name}</strong> (
                    {detailTarget.owner.email})
                  </span>
                </div>
                {detailTarget.website && (
                  <div className="flex items-center gap-2 text-[#546b61]">
                    <Globe className="h-4 w-4 shrink-0 text-[#0f5d4e]" />
                    <a
                      href={detailTarget.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 truncate font-medium text-[#0f5d4e] hover:underline"
                    >
                      {detailTarget.website}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                )}
                {detailTarget.address && (
                  <div className="flex items-center gap-2 text-[#546b61] sm:col-span-2">
                    <MapPin className="h-4 w-4 shrink-0 text-[#0f5d4e]" />
                    <span>{detailTarget.address}</span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#52675c]">
                  {locale === 'en' ? 'Vietnamese description' : 'Mô tả tiếng Việt'}
                </p>
                <div className="rounded-xl border border-[#e1e9e5] bg-white p-3.5">
                  <MarkdownPreview
                    content={detailTarget.translations.vi.description}
                    emptyText="—"
                  />
                </div>
              </div>

              {detailTarget.translations.en && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#52675c]">
                    EN: {detailTarget.translations.en.name}
                  </p>
                  <div className="rounded-xl border border-[#e1e9e5] bg-white p-3.5">
                    <MarkdownPreview
                      content={detailTarget.translations.en.description}
                      emptyText="—"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button variant="outline" onClick={() => setDetailTarget(null)}>
                  {ui.close}
                </Button>
              </div>
            </div>
          )}
        </Modal.Content>
      </Modal.Root>

      <ConfirmDialog
        open={Boolean(approveTarget)}
        title={msg.companies.approveConfirmTitle}
        description={
          <div className="space-y-1 text-[#546b61]">
            {approveTarget && (
              <p className="font-semibold text-[#172c29]">{approveTarget.translations.vi.name}</p>
            )}
            <p>{msg.companies.approveConfirmDesc}</p>
          </div>
        }
        confirmLabel={msg.companies.approve}
        cancelLabel={ui.cancel}
        loading={busy}
        onCancel={() => setApproveTarget(null)}
        onConfirm={handleApprove}
      />

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title={msg.companies.rejectTitle}
        description={
          <div className="space-y-1 text-[#546b61]">
            {rejectTarget && (
              <p className="font-semibold text-[#172c29]">{rejectTarget.translations.vi.name}</p>
            )}
            <p>{msg.companies.rejectDesc}</p>
          </div>
        }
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
