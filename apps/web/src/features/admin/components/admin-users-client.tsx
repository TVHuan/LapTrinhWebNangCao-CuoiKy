'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { USER_ROLES, UserStatus } from '@ltwnc/shared/client';

import { FilterBar } from '@/components/backoffice/filter-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import enAdmin from '@/messages/en/admin.json';
import enUi from '@/messages/en/ui.json';
import viAdmin from '@/messages/vi/admin.json';
import viUi from '@/messages/vi/ui.json';

import { lockAdminUserAction, unlockAdminUserAction } from '../actions';

import type { DataTableColumn } from '@/components/ui/data-table';
import type { AdminUser, Locale, Paginated } from '@ltwnc/shared';

export interface AdminUsersClientProps {
  locale: Locale;
  currentUserId: string;
  data: Paginated<AdminUser>;
}

export function AdminUsersClient({ locale, currentUserId, data }: AdminUsersClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const msg = locale === 'en' ? enAdmin : viAdmin;
  const ui = locale === 'en' ? enUi : viUi;

  const [lockTarget, setLockTarget] = useState<AdminUser | null>(null);
  const [unlockTarget, setUnlockTarget] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [isNavigating, startTransition] = useTransition();

  function changePage(nextPage: number) {
    if (nextPage === data.meta.page) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    startTransition(() => router.push(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  async function handleLock() {
    if (!lockTarget) return;
    setBusy(true);
    const res = await lockAdminUserAction(locale, lockTarget.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    setLockTarget(null);
    toast.success(msg.toasts.locked);
  }

  async function handleUnlock() {
    if (!unlockTarget) return;
    setBusy(true);
    const res = await unlockAdminUserAction(locale, unlockTarget.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    setUnlockTarget(null);
    toast.success(msg.toasts.unlocked);
  }

  const columns: DataTableColumn<AdminUser>[] = [
    {
      key: 'user',
      header: msg.table.user,
      render: (row) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium">{row.name}</span>
            {row.id === currentUserId && <Badge tone="info">{msg.users.selfBadge}</Badge>}
          </div>
          <p className="text-xs text-slate-500">{row.email}</p>
          {row.company && <p className="text-xs text-slate-600">{row.company.name}</p>}
        </div>
      ),
    },
    {
      key: 'role',
      header: msg.table.role,
      render: (row) => <Badge tone="neutral">{msg.roles[row.role]}</Badge>,
    },
    {
      key: 'status',
      header: msg.table.status,
      render: (row) => <StatusBadge status={row.status} label={msg.userStatuses[row.status]} />,
    },
    {
      key: 'actions',
      header: ui.actions,
      render: (row) => {
        const isSelf = row.id === currentUserId;
        return row.status === UserStatus.ACTIVE ? (
          <Button size="sm" variant="danger" disabled={isSelf} onClick={() => setLockTarget(row)}>
            {msg.users.lock}
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setUnlockTarget(row)}>
            {msg.users.unlock}
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{msg.users.title}</h1>

      <FilterBar
        searchPlaceholder={ui.search}
        submitLabel={ui.filter}
        resetLabel={ui.reset}
        selects={[
          {
            key: 'role',
            label: msg.table.role,
            placeholder: msg.table.all,
            options: USER_ROLES.map((r) => ({ value: r, label: msg.roles[r] })),
          },
          {
            key: 'status',
            label: msg.table.status,
            placeholder: msg.table.all,
            options: Object.values(UserStatus).map((s) => ({
              value: s,
              label: msg.userStatuses[s],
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

      <ConfirmDialog
        open={Boolean(lockTarget)}
        title={msg.users.lockConfirmTitle}
        description={msg.users.lockConfirmDesc}
        confirmLabel={msg.users.lock}
        cancelLabel={ui.cancel}
        destructive
        loading={busy}
        onCancel={() => setLockTarget(null)}
        onConfirm={handleLock}
      />

      <ConfirmDialog
        open={Boolean(unlockTarget)}
        title={msg.users.unlockConfirmTitle}
        description={msg.users.unlockConfirmDesc}
        confirmLabel={msg.users.unlock}
        cancelLabel={ui.cancel}
        loading={busy}
        onCancel={() => setUnlockTarget(null)}
        onConfirm={handleUnlock}
      />
    </div>
  );
}
//Admin Danh mục