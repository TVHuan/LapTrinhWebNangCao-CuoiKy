import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, FilePlus2, FileText, PenTool } from 'lucide-react';
import {
  CV_DOCUMENT_MAX_COUNT,
  CV_MAX_COUNT,
  type CvDocument,
  type CvFile,
} from '@ltwnc/shared/client';
import { requireVerifiedUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { ActionForm } from '@/features/candidate/action-form';
import { FileInput } from '@/components/ui/file-input';
import { buttonVariants } from '@/components/ui/button';
import { CvDocumentsGrid } from '@/features/cv-studio/components/cv-hub-client';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
import { formatFileSize } from '@/lib/format-size';
import { formatDate } from '@/lib/format-date';

export default async function CandidateCvsPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  const { token } = await requireVerifiedUser(['CANDIDATE'], locale);
  const [documents, files] = await Promise.all([
    apiData<CvDocument[]>('/me/cv-documents', { token, locale }),
    apiData<CvFile[]>('/me/cvs', { token, locale }),
  ]);
  const t = dictionary(locale);
  const vi = locale === 'vi';

  return (
    <>
      <h1>{vi ? 'Quản lý CV' : 'My CVs'}</h1>
      <p>
        {vi
          ? 'Tạo CV trực tuyến chuẩn ATS, đánh giá bằng AI hoặc tải tệp PDF sẵn sàng ứng tuyển.'
          : 'Create ATS-ready online CVs, review with AI, or upload PDFs ready for applications.'}
      </p>

      {/* Khu 1: CV thiết kế trên InternPath */}
      <section className="panel mb-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h2 className="mb-0 text-base font-bold text-[#172c29]">
              {vi ? 'CV đã tạo trên InternPath' : 'CVs created on InternPath'}{' '}
              <span className="font-medium text-[#62736f]">
                ({documents.length}/{CV_DOCUMENT_MAX_COUNT})
              </span>
            </h2>
            <Link
              href={`/${locale}/cv`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f5d4e] transition-colors hover:text-[#0b473b] hover:underline"
            >
              {vi ? 'Mở CV Studio toàn màn hình' : 'Open full CV Studio'}
              <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/${locale}/cv/templates?mode=canvas`}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              <PenTool size={14} />
              {vi ? 'Thiết kế Canvas' : 'Canvas builder'}
            </Link>
            <Link
              href={`/${locale}/cv/templates`}
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              <FilePlus2 size={14} />
              {vi ? 'Tạo CV mới' : 'Create CV'}
            </Link>
          </div>
        </div>

        <CvDocumentsGrid locale={locale} documents={documents} compact />
      </section>

      {/* Khu 2: CV PDF tải lên & sẵn sàng nộp đơn */}
      <section id="upload" className="panel p-5">
        <div className="mb-4">
          <h2 className="mb-0.5 text-base font-bold text-[#172c29]">
            {vi ? 'CV PDF đã tải lên' : 'Uploaded PDF CVs'}{' '}
            <span className="font-medium text-[#62736f]">
              ({files.length}/{CV_MAX_COUNT})
            </span>
          </h2>
          <p className="mb-0 text-xs text-[#62736f]">
            {vi
              ? 'Tải trực tiếp tệp PDF có sẵn hoặc xuất PDF từ bản thiết kế phía trên để chọn khi ứng tuyển.'
              : 'Upload your own PDF or publish from CV Studio above to attach to job applications.'}
          </p>
        </div>

        <div className="mb-5">
          <ActionForm
            locale={locale}
            operation="cv-upload"
            label={t.upload}
            variant="btn-primary"
            disabled={files.length >= CV_MAX_COUNT}
          >
            <FileInput
              name="file"
              locale={locale}
              variant="dropzone"
              label={vi ? 'Tải lên tệp CV mới (PDF)' : 'Upload new CV file (PDF)'}
              accept="application/pdf,.pdf"
              required
              disabled={files.length >= CV_MAX_COUNT}
              hint={`${vi ? 'PDF tối đa 5 MB · Tối đa 5 CV.' : 'PDF up to 5 MB · Maximum 5 CVs.'} ${files.length}/${CV_MAX_COUNT}`}
            />
          </ActionForm>
        </div>

        {files.length > 0 ? (
          <div className="space-y-2.5">
            {files.map((cv) => (
              <article
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e1e9e5] bg-white px-3.5 py-3"
                key={cv.id}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf6f3] text-[#0f5d4e]">
                    <FileText size={17} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-[#172c29]">{cv.originalName}</h3>
                    <p className="mb-0 text-xs text-[#62736f]">
                      {formatFileSize(cv.size, locale)} ·{' '}
                      {formatDate(cv.createdAt, vi ? 'vi' : 'en')}
                      {cv.isDefault && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#edf6f3] px-2 py-0.5 text-[11px] font-semibold text-[#0f5d4e]">
                          <CheckCircle2 size={11} />
                          {vi ? 'Mặc định khi ứng tuyển' : 'Default for applying'}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="row-actions">
                  <ActionForm
                    locale={locale}
                    operation="cv-download"
                    id={cv.id}
                    label={t.download}
                  />
                  {!cv.isDefault && (
                    <ActionForm
                      locale={locale}
                      operation="cv-default"
                      id={cv.id}
                      label={t.defaultCv}
                    />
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
            ))}
          </div>
        ) : (
          <p className="mb-0 rounded-xl border border-dashed border-[#cbd5e1] px-4 py-5 text-center text-sm text-[#62736f]">
            {vi
              ? 'Chưa có tệp PDF nào. Tải CV lên hoặc bấm "Lưu & Xuất PDF" trong CV Studio để dùng khi nộp đơn.'
              : 'No PDF CVs yet. Upload a PDF or publish one from CV Studio to apply for jobs.'}
          </p>
        )}

        <p className="mt-3.5 mb-0 text-xs text-[#62736f]">
          {vi
            ? 'CV PDF được lưu riêng tư và chỉ chia sẻ với nhà tuyển dụng khi bạn nộp đơn. Link tải xuống hết hạn sau 60 giây.'
            : 'PDF CVs are stored privately and shared only when you apply. Download links expire after 60 seconds.'}
        </p>
      </section>
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'My CVs' : 'Quản lý CV',
    robots: { index: false, follow: false },
  };
}
