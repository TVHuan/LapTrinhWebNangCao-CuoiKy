'use client';

import { Building2, Lock, Mail, ShieldCheck, Unlock, User, Users } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { Role, USER_ROLES, UserStatus } from '@ltwnc/shared/client';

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

import type { BadgeTone } from '@/components/ui/badge';
import type { DataTableColumn } from '@/components/ui/data-table';
import type { AdminUser, Locale, Paginated, UserRole } from '@ltwnc/shared';
import type { LucideIcon } from 'lucide-react';

export interface AdminUsersClientProps {
  locale: Locale;
  currentUserId: string;
  data: Paginated<AdminUser>;
}

const ROLE_STYLES: Record<UserRole, { tone: BadgeTone; avatar: string; Icon: LucideIcon }> = {
  [Role.ADMIN]: {
    tone: 'info',
    avatar: 'bg-[#e9f4ed] text-[#087f6b]',
    Icon: ShieldCheck,
  },
  [Role.RECRUITER]: {
    tone: 'warning',
    avatar: 'bg-amber-100 text-amber-800',
    Icon: Building2,
  },
  [Role.CANDIDATE]: {
    tone: 'neutral',
    avatar: 'bg-[#f3f6f4] text-[#52675c]',
    Icon: User,
  },
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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
      render: (row) => {
        const roleStyle = ROLE_STYLES[row.role];
        return (
          <div className="flex items-start gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${roleStyle.avatar}`}
              aria-hidden="true"
            >
              {getInitials(row.name)}
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#172c29]">{row.name}</span>
                {row.id === currentUserId && <Badge tone="info">{msg.users.selfBadge}</Badge>}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#546b61]">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#62736f]" />
                <span className="truncate">{row.email}</span>
              </div>
              {row.company && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#52675c]">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#087f6b]" />
                  <span className="truncate">{row.company.name}</span>
                </div>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'role',
      header: msg.table.role,
      className: 'whitespace-nowrap',
      render: (row) => {
        const { tone, Icon } = ROLE_STYLES[row.role];
        return (
          <Badge tone={tone} className="gap-1.5">
            <Icon className="h-3.5 w-3.5" />
            {msg.roles[row.role]}
          </Badge>
        );
      },
    },
    {
      key: 'status',
      header: msg.table.status,
      className: 'whitespace-nowrap',
      render: (row) => <StatusBadge status={row.status} label={msg.userStatuses[row.status]} />,
    },
    {
      key: 'actions',
      header: ui.actions,
      className: 'text-right whitespace-nowrap',
      render: (row) => {
        const isSelf = row.id === currentUserId;
        return (
          <div className="flex justify-end">
            {row.status === UserStatus.ACTIVE ? (
              <Button
                size="sm"
                variant="outline"
                disabled={isSelf}
                className="border-red-200 !text-red-700 hover:border-red-300 hover:bg-red-50 hover:!text-red-800"
                onClick={() => setLockTarget(row)}
              >
                <Lock className="h-3.5 w-3.5" />
                {msg.users.lock}
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setUnlockTarget(row)}>
                <Unlock className="h-3.5 w-3.5" />
                {msg.users.unlock}
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf7f3] text-[#087f6b]">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#172c29]">{msg.users.title}</h1>
            <Badge tone="info">
              {msg.users.totalCount.replace('{count}', String(data.meta.total))}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[#546b61]">{msg.users.subtitle}</p>
        </div>
      </div>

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
        description={
          <div className="space-y-1.5 text-[#546b61]">
            {lockTarget && (
              <p className="font-medium text-[#172c29]">
                {lockTarget.name} ({lockTarget.email})
              </p>
            )}
            <p>{msg.users.lockConfirmDesc}</p>
          </div>
        }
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
        description={
          <div className="space-y-1.5 text-[#546b61]">
            {unlockTarget && (
              <p className="font-medium text-[#172c29]">
                {unlockTarget.name} ({unlockTarget.email})
              </p>
            )}
            <p>{msg.users.unlockConfirmDesc}</p>
          </div>
        }
        confirmLabel={msg.users.unlock}
        cancelLabel={ui.cancel}
        loading={busy}
        onCancel={() => setUnlockTarget(null)}
        onConfirm={handleUnlock}
      />
    </div>
  );
}
