'use client';

import { AlertCircle, ArrowRight, Briefcase, LayoutDashboard } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ApplicationStatus, CompanyStatus } from '@ltwnc/shared/client';

import { StatCard } from '@/components/backoffice/stat-card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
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
      header: msg.jobs.columnTitle,
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${locale}/recruiter/jobs/${row.jobId}/applications`}
            className="font-semibold text-[#172c29] transition hover:text-[#0f5d4e] hover:underline"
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
      className: 'text-right',
      render: (row) => (
        <Badge tone="info" className="font-semibold tabular-nums">
          {row.total}
        </Badge>
      ),
    },
    {
      key: 'submitted',
      header: msg.statuses.SUBMITTED,
      className: 'text-right',
      render: (row) => (
        <span className="font-medium text-[#546b61] tabular-nums">
          {row.byStatus.SUBMITTED ?? 0}
        </span>
      ),
    },
    {
      key: 'interview',
      header: msg.statuses.INTERVIEW,
      className: 'text-right',
      render: (row) => (
        <span className="font-medium text-[#546b61] tabular-nums">
          {row.byStatus.INTERVIEW ?? 0}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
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
        <div className="flex flex-wrap gap-2.5">
          {company.status !== CompanyStatus.APPROVED && (
            <Link
              href={`/${locale}/recruiter/company`}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              <AlertCircle className="h-4 w-4 text-amber-700" />
              {msg.dashboard.completeCompanyCta}
            </Link>
          )}
          <Link
            href={`/${locale}/recruiter/applications`}
            className={buttonVariants({ variant: 'primary' })}
          >
            <Briefcase className="h-4 w-4" />
            {msg.dashboard.reviewApplicationsCta}
            <ArrowRight className="h-4 w-4" />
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

      <section className="space-y-3 rounded-2xl border border-[#e1e9e5] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-[#0f5d4e]" />
          <h2 className="text-base font-semibold text-[#172c29]">{msg.dashboard.jobsTableTitle}</h2>
        </div>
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
