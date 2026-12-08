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
import { FormSubmitButton } from '@/components/ui/form-submit-button';
import type { Locale } from '@/lib/routes';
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
      <header className="candidate-page-heading">
        <h1>{t.applications}</h1>
        <p>
          {locale === 'vi'
            ? 'Theo dõi từng bước trong hành trình ứng tuyển.'
            : 'Follow every step of your application journey.'}
        </p>
      </header>
      <form action={`/${locale}/candidate/applications`} className="candidate-filter-bar">
        <Select
          name="status"
          label={t.status}
          placeholder={t.all}
          defaultValue={first(q.status) ?? ''}
          options={Object.values(ApplicationStatus).map((status) => ({
            value: status,
            label: statusLabel(status, locale),
          }))}
          containerClassName="mb-0"
        />
        <FormSubmitButton
          className="btn btn-primary"
          pendingLabel={locale === 'vi' ? 'Đang lọc...' : 'Filtering...'}
        >
          {t.filter}
        </FormSubmitButton>
      </form>
      {data.data.length ? (
        <div className="candidate-application-list">
          {data.data.map((a) => (
            <Link
              className="row-card candidate-application-card"
              key={a.id}
              href={`/${locale}/candidate/applications/${a.id}`}
            >
              <div className="candidate-application-info">
                <h3>{a.job.title}</h3>
                <p className="application-company">{a.job.company.name}</p>
                <p className="application-date">
                  <time dateTime={a.submittedAt}>
                    {new Date(a.submittedAt).toLocaleDateString(
                      locale === 'vi' ? 'vi-VN' : 'en-GB',
                    )}
                  </time>
                </p>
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
