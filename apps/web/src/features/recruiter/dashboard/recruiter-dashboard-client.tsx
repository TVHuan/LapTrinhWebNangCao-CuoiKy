'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ApplicationStatus, CompanyStatus } from '@ltwnc/shared/client';

import { StatCard } from '@/components/backoffice/stat-card';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/ui/data-table';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/ui/status-badge';
import enRecruiter from '@/messages/en/recruiter.json';
import viRecruiter from '@/messages/vi/recruiter.json';

import type { DataTableColumn } from '@/components/ui/data-table';
import type { Locale, RecruiterCompany, RecruiterJobStats, RecruiterStats } from '@ltwnc/shared';

const StatusBarChart = dynamic(
  () => import('@/components/backoffice/status-bar-chart').then((m) => m.StatusBarChart),
  { loading: () => <Skeleton className="h-64 w-full" /> },
);

export interface RecruiterDashboardClientProps {
  locale: Locale;
  stats: RecruiterStats;
  company: RecruiterCompany;
}

export function RecruiterDashboardClient({
  locale,
  stats,
  company,
}: RecruiterDashboardClientProps) {
  const router = useRouter();
  const msg = locale === 'en' ? enRecruiter : viRecruiter;

  const chartItems = Object.values(ApplicationStatus).map((status) => ({
    key: status,
    label: msg.statuses[status as keyof typeof msg.statuses],
    value: stats.totals.byStatus[status] ?? 0,
  }));

  const columns: DataTableColumn<RecruiterJobStats>[] = [
    {
      key: 'title',
      header: msg.jobs.title,
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${locale}/recruiter/jobs/${row.jobId}/applications`}
            className="font-medium text-[#087f6b] hover:underline"
          >
            {row.title}
          </Link>
          {row.isHidden && <Badge tone="danger">{msg.jobs.hiddenBadge}</Badge>}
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
      key: 'total',
      header: msg.dashboard.totalApplications,
      render: (row) => <span className="font-semibold tabular-nums">{row.total}</span>,
    },
    {
      key: 'submitted',
      header: msg.statuses.SUBMITTED,
      render: (row) => <span className="tabular-nums">{row.byStatus.SUBMITTED ?? 0}</span>,
    },
    {
      key: 'interview',
      header: msg.statuses.INTERVIEW,
      render: (row) => <span className="tabular-nums">{row.byStatus.INTERVIEW ?? 0}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{msg.dashboard.title}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{msg.dashboard.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {company.status !== CompanyStatus.APPROVED && (
            <Link
              href={`/${locale}/recruiter/company`}
              className="inline-flex items-center rounded-lg border border-amber-400 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100"
            >
              {msg.dashboard.completeCompanyCta}
            </Link>
          )}
          <Link
            href={`/${locale}/recruiter/jobs`}
            className="inline-flex items-center rounded-lg bg-[#087f6b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066956]"
          >
            {msg.dashboard.reviewApplicationsCta}
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={msg.dashboard.totalApplications} value={stats.totals.total} />
        <StatCard label={msg.statuses.SUBMITTED} value={stats.totals.byStatus.SUBMITTED ?? 0} />
        <StatCard label={msg.statuses.INTERVIEW} value={stats.totals.byStatus.INTERVIEW ?? 0} />
        <StatCard label={msg.statuses.PASSED} value={stats.totals.byStatus.PASSED ?? 0} />
      </div>

      <StatusBarChart title={msg.dashboard.chartTitle} items={chartItems} />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{msg.dashboard.jobsTableTitle}</h2>
        <DataTable
          columns={columns}
          rows={stats.jobs}
          pagination={
            stats.jobsMeta
              ? {
                  page: stats.jobsMeta.page,
                  limit: stats.jobsMeta.limit,
                  totalPages: stats.jobsMeta.totalPages,
                  onPageChange: (page) => router.push(`/${locale}/recruiter?page=${page}`),
                }
              : undefined
          }
          getRowKey={(row) => row.jobId}
          emptyTitle={msg.dashboard.noJobs}
        />
      </section>
    </div>
  );
}
