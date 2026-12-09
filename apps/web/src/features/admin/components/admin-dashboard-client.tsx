'use client';

import { LayoutDashboard, Trophy } from 'lucide-react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { ApplicationStatus, JobStatus } from '@ltwnc/shared/client';

import { StatCard } from '@/components/backoffice/stat-card';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/ui/data-table';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import enAdmin from '@/messages/en/admin.json';
import enRecruiter from '@/messages/en/recruiter.json';
import enUi from '@/messages/en/ui.json';
import viAdmin from '@/messages/vi/admin.json';
import viRecruiter from '@/messages/vi/recruiter.json';
import viUi from '@/messages/vi/ui.json';

import type { DataTableColumn } from '@/components/ui/data-table';
import type { AdminStats, Locale } from '@ltwnc/shared';

const StatusBarChart = dynamic(
  () => import('@/components/backoffice/status-bar-chart').then((m) => m.StatusBarChart),
  { loading: () => <Skeleton className="h-64 w-full" /> },
);

export interface AdminDashboardClientProps {
  locale: Locale;
  stats: AdminStats;
}

export function AdminDashboardClient({ locale, stats }: AdminDashboardClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, startTransition] = useTransition();
  const msg = locale === 'en' ? enAdmin : viAdmin;
  const statuses = (locale === 'en' ? enRecruiter : viRecruiter).statuses;
  const ui = locale === 'en' ? enUi : viUi;

  const rangeSubtitle = msg.dashboard.rangeLabel.replace('{days}', String(stats.days));

  const jobsItems = [
    ...Object.values(JobStatus).map((status) => ({
      key: status,
      label: statuses[status as keyof typeof statuses],
      value: stats.jobsByStatus[status] ?? 0,
    })),
    {
      key: 'hidden',
      label: locale === 'en' ? 'Hidden' : 'Bị ẩn',
      value: stats.jobsByStatus.hidden ?? 0,
      colorClass: 'bg-red-600',
    },
  ];

  const appItems = Object.values(ApplicationStatus).map((status) => ({
    key: status,
    label: statuses[status as keyof typeof statuses],
    value: stats.applicationsByStatus[status] ?? 0,
  }));

  const dailyItems = stats.applicationsPerDay.slice(-14).map((d) => ({
    key: d.date,
    // "2026-11-26" → "26/11/2026" (vi) / "26/11/2026" (en-GB) cho thống nhất dd/mm/yyyy.
    label: d.date.split('-').reverse().join('/'),
    value: d.count,
  }));

  const topColumns: DataTableColumn<AdminStats['topCompanies'][number]>[] = [
    {
      key: 'name',
      header: msg.table.company,
      render: (row) => <span className="font-semibold text-[#172c29]">{row.name}</span>,
    },
    {
      key: 'count',
      header: msg.table.applications,
      className: 'text-right',
      render: (row) => (
        <Badge tone="info" className="font-semibold tabular-nums">
          {row.applicationCount}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6" aria-busy={isNavigating || undefined}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ecf3ef] text-[#0f5d4e]">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#172c29]">
              {msg.dashboard.title}
            </h1>
            <p className="mt-1 text-sm text-[#546b61]">{msg.dashboard.subtitle}</p>
          </div>
        </div>
        <div className="w-48">
          <Select
            label={msg.dashboard.daysRange}
            value={String(stats.days)}
            onValueChange={(value) => {
              if (Number(value) === stats.days) return;
              startTransition(() => router.push(`${pathname}?days=${value}`, { scroll: false }));
            }}
            options={[
              { value: '7', label: msg.dashboard.daysOption.replace('{days}', '7') },
              { value: '30', label: msg.dashboard.daysOption.replace('{days}', '30') },
              { value: '90', label: msg.dashboard.daysOption.replace('{days}', '90') },
              { value: '365', label: msg.dashboard.daysOption.replace('{days}', '365') },
            ]}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={msg.dashboard.pendingCompanies}
          value={stats.pendingCompanies}
          hint={msg.dashboard.allTimeLabel}
        />
        <StatCard
          label={statuses.PUBLISHED}
          value={stats.jobsByStatus.PUBLISHED ?? 0}
          hint={msg.dashboard.allTimeLabel}
        />
        <StatCard
          label={locale === 'en' ? 'Hidden jobs' : 'Tin bị ẩn'}
          value={stats.jobsByStatus.hidden ?? 0}
          hint={msg.dashboard.allTimeLabel}
        />
        <StatCard
          label={statuses.SUBMITTED}
          value={stats.applicationsByStatus.SUBMITTED ?? 0}
          hint={msg.dashboard.allTimeLabel}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <StatusBarChart
          title={msg.dashboard.jobsByStatus}
          subtitle={msg.dashboard.allTimeLabel}
          items={jobsItems}
        />
        <StatusBarChart
          title={msg.dashboard.applicationsByStatus}
          subtitle={msg.dashboard.allTimeLabel}
          items={appItems}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <StatusBarChart
          title={msg.dashboard.dailyApplications}
          subtitle={rangeSubtitle}
          items={dailyItems}
        />
        <section className="space-y-3 rounded-2xl border border-[#e1e9e5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#0f5d4e]" />
              <h2 className="text-base font-semibold text-[#172c29]">
                {msg.dashboard.topCompanies}
              </h2>
            </div>
            <span className="rounded-full bg-[#f3f6f4] px-2.5 py-0.5 text-xs font-medium text-[#546b61]">
              {rangeSubtitle}
            </span>
          </div>
          <DataTable
            columns={topColumns}
            rows={stats.topCompanies}
            getRowKey={(row) => row.id}
            emptyTitle={ui.empty}
          />
        </section>
      </div>
    </div>
  );
}
