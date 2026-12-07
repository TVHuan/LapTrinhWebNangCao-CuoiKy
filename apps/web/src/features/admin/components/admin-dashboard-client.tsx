'use client';

import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { ApplicationStatus, JobStatus } from '@ltwnc/shared';

import { StatCard } from '@/components/backoffice/stat-card';
import { DataTable } from '@/components/ui/data-table';
import { Select } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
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
    label: d.date,
    value: d.count,
  }));

  const topColumns: DataTableColumn<AdminStats['topCompanies'][number]>[] = [
    {
      key: 'name',
      header: msg.table.company,
      render: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: 'count',
      header: msg.table.applications,
      render: (row) => <span className="font-semibold tabular-nums">{row.applicationCount}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{msg.dashboard.title}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{msg.dashboard.subtitle}</p>
        </div>
        <div className="w-48">
          {isNavigating && (
            <Spinner
              className="mb-1 text-[#087f6b]"
              label={locale === 'vi' ? 'Đang tải' : 'Loading'}
            />
          )}
          <Select
            label={msg.dashboard.daysRange}
            value={String(stats.days)}
            onValueChange={(value) =>
              startTransition(() => router.push(`${pathname}?days=${value}`))
            }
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
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold">{msg.dashboard.topCompanies}</h2>
            <span className="text-xs text-slate-500">{rangeSubtitle}</span>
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
