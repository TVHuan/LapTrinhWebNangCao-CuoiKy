import type { CvFile } from '@ltwnc/shared';
import { requireUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { ActionForm } from '@/features/candidate/action-form';
import { EmptyState } from '@/features/public/components';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
export default async function Cvs({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params,
    { token } = await requireUser(['CANDIDATE'], locale),
    cvs = await apiData<CvFile[]>('/me/cvs', { token, locale }),
    t = dictionary(locale),
    vi = locale === 'vi';
  return (
    <>
      <h1>{t.cvs}</h1>
      <p>
        {vi
          ? 'Chuẩn bị một CV phù hợp cho cơ hội bạn mong muốn.'
          : 'Prepare the right CV for your next opportunity.'}
      </p>
      <section className="panel mb-7">
        <h2>{t.upload}</h2>
        <ActionForm
          locale={locale}
          operation="cv-upload"
          label={t.upload}
          variant="btn-primary"
          disabled={cvs.length >= 5}
        >
          <label className="field">
            {vi ? 'Tệp CV (PDF)' : 'CV file (PDF)'}
            <input
              type="file"
              name="file"
              accept="application/pdf,.pdf"
              required
              disabled={cvs.length >= 5}
            />
            <small>
              {vi ? 'PDF tối đa 5 MB · Tối đa 5 CV.' : 'PDF up to 5 MB · Maximum 5 CVs.'}{' '}
              {cvs.length}/5
            </small>
          </label>
        </ActionForm>
      </section>
      {cvs.length ? (
        cvs.map((cv) => (
          <article className="row-card" key={cv.id}>
            <div>
              <h3>{cv.originalName}</h3>
              <p>
                {(cv.size / 1024).toFixed(0)} KB ·{' '}
                {new Date(cv.createdAt).toLocaleDateString(vi ? 'vi-VN' : 'en-GB')}
                {cv.isDefault && ` · ${vi ? 'Mặc định' : 'Default'}`}
              </p>
            </div>
            <div className="row-actions">
              <ActionForm locale={locale} operation="cv-download" id={cv.id} label={t.download} />
              {!cv.isDefault && (
                <ActionForm locale={locale} operation="cv-default" id={cv.id} label={t.defaultCv} />
              )}
              <ActionForm
                locale={locale}
                operation="cv-delete"
                id={cv.id}
                label={t.remove}
                variant="btn-danger"
                confirm={
                  vi
                    ? 'Xóa CV khỏi danh sách? CV trong những đơn đã nộp vẫn được giữ nguyên.'
                    : 'Remove this CV from your library? Submitted applications will keep their CV copy.'
                }
              />
            </div>
          </article>
        ))
      ) : (
        <EmptyState
          locale={locale}
          message={vi ? 'Chưa có CV' : 'No CVs yet'}
          hint={
            vi
              ? 'Tải CV PDF đầu tiên bằng biểu mẫu phía trên. Bạn có thể lưu tối đa 5 phiên bản.'
              : 'Upload your first PDF CV using the form above. You can keep up to 5 versions.'
          }
        />
      )}
      <p className="text-xs mt-5">
        {vi
          ? 'CV chỉ được chia sẻ với nhà tuyển dụng qua đơn ứng tuyển. Link tải được tạo mới khi bạn bấm tải xuống.'
          : 'CVs are only shared with employers through applications. A fresh download link is created when requested.'}
      </p>
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: dictionary(locale).cvs };
}
