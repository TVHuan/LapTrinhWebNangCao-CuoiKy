import Link from 'next/link';
import { myApplicationsQuerySchema, type CandidateApplicationListItem } from '@ltwnc/shared';
import { ApplicationStatus } from '@ltwnc/shared/client';
import { requireUser } from '@/lib/auth/require-user';
import { apiPage } from '@/lib/api/server';
import { EmptyState, Pagination } from '@/features/public/components';
import { cleanQuery, first, queryString, type SearchQuery } from '@/features/public/query';
import { dictionary, statusLabel } from '@/i18n/config';
import { StatusBadge } from '@/components/ui/status-badge';
import { Select } from '@/components/ui/select';
import { FilterForm } from '@/components/ui/filter-form';
import { FormSubmitButton } from '@/components/ui/form-submit-button';
import type { Locale } from '@/lib/routes';
import { companyInitials } from '@/lib/company-initials';
import { formatDate } from '@/lib/format-date';

function CompanyLogo({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const initials = companyInitials(name);

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#e1e9e5] bg-[#f4f8f6] text-xs font-bold text-[#0f5d4e]">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={name} className="h-full w-full object-cover" />
      ) : (
        initials
      )}
    </div>
  );
}

export default async function Applications({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchQuery>;
}) {
  const { locale } = await params,
    q = cleanQuery(await searchParams),
    { token } = await requireUser(['CANDIDATE'], locale),
    t = dictionary(locale);
  const parsed = myApplicationsQuerySchema.safeParse(q);
  const data = await apiPage<CandidateApplicationListItem>(
    `/me/applications?${parsed.success ? queryString(q, ['page', 'status']) : ''}&limit=12`,
    { token, locale },
  );
  return (
    <>
      <h1>{t.applications}</h1>
      <p>
        {locale === 'vi'
          ? 'Theo dõi từng bước trong hành trình ứng tuyển.'
          : 'Follow every step of your application journey.'}
      </p>
      <FilterForm
        action={`/${locale}/candidate/applications`}
        className="mt-5 mb-6 flex flex-wrap items-end gap-3"
      >
        <Select
          name="status"
          label={t.status}
          placeholder={t.all}
          defaultValue={first(q.status) ?? ''}
          options={Object.values(ApplicationStatus).map((status) => ({
            value: status,
            label: statusLabel(status, locale),
          }))}
          containerClassName="mb-0 min-w-[220px] flex-1"
        />
        <FormSubmitButton
          className="btn btn-primary h-11 min-h-11 shrink-0 whitespace-nowrap px-5"
          pendingLabel={locale === 'vi' ? 'Đang lọc...' : 'Filtering...'}
        >
          {t.filter}
        </FormSubmitButton>
      </FilterForm>
      {data.data.length ? (
        <div className="space-y-3">
          {data.data.map((a) => (
            <Link
              className="row-card"
              key={a.id}
              href={`/${locale}/candidate/applications/${a.id}`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <CompanyLogo name={a.job.company.name} logoUrl={a.job.company.logoUrl} />
                <div className="min-w-0">
                  <h3 className="truncate">{a.job.title}</h3>
                  <p>
                    {a.job.company.name} · {formatDate(a.submittedAt, locale)}
                  </p>
                </div>
              </div>
              <StatusBadge status={a.status} label={statusLabel(a.status, locale)} />
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          locale={locale}
          message={
            first(q.status)
              ? locale === 'vi'
                ? 'Không có đơn ở trạng thái này'
                : 'No applications with this status'
              : locale === 'vi'
                ? 'Chưa có đơn ứng tuyển'
                : 'No applications yet'
          }
          hint={
            first(q.status)
              ? locale === 'vi'
                ? 'Chọn tất cả trạng thái để xem những đơn khác.'
                : 'Choose all statuses to see your other applications.'
              : locale === 'vi'
                ? 'Đơn đã gửi sẽ xuất hiện tại đây cùng trạng thái và phản hồi từ nhà tuyển dụng.'
                : 'Your submitted applications will appear here with their status and employer responses.'
          }
        />
      )}
      <Pagination
        meta={data.meta}
        base={`/${locale}/candidate/applications`}
        query={q}
        locale={locale}
      />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: dictionary(locale).applications };
}
