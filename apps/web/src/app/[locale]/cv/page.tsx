import Link from 'next/link';
import {
  CheckCircle2,
  FilePlus2,
  FileText,
  Layers,
  PenTool,
  Sparkles,
  Upload,
  UserRound,
} from 'lucide-react';
import {
  CV_DOCUMENT_MAX_COUNT,
  CV_MAX_COUNT,
  type CvDocument,
  type CvFile,
} from '@ltwnc/shared/client';
import { requireUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { ActionForm } from '@/features/candidate/action-form';
import { FileInput } from '@/components/ui/file-input';
import { buttonVariants } from '@/components/ui/button';
import { CvDocumentsGrid } from '@/features/cv-studio/components/cv-hub-client';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
import { formatFileSize } from '@/lib/format-size';
import { formatDate } from '@/lib/format-date';

export default async function CvHubPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const { user, token } = await requireUser(['CANDIDATE'], locale);
  const [documents, files] = await Promise.all([
    apiData<CvDocument[]>('/me/cv-documents', { token, locale }),
    apiData<CvFile[]>('/me/cvs', { token, locale }),
  ]);
  const t = dictionary(locale);
  const vi = locale === 'vi';

  const initials = (user.name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="container py-8">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {/* Card 1: CV đã tạo trên InternPath (giống TopCV) */}
          <section className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-xs">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0f172a]">
                  {vi ? 'CV đã tạo trên InternPath' : 'CVs created on InternPath'}
                </h1>
                <p className="mt-1 text-sm text-[#64748b]">
                  {vi
                    ? `Quản lý, chỉnh sửa theo mẫu chuẩn ATS hoặc tự thiết kế dạng Canvas (${documents.length}/${CV_DOCUMENT_MAX_COUNT}).`
                    : `Create, edit with ATS templates or freeform Canvas (${documents.length}/${CV_DOCUMENT_MAX_COUNT}).`}
                </p>
              </div>
              <Link
                href={`/${locale}/cv/templates`}
                className={buttonVariants({
                  variant: 'primary',
                  size: 'md',
                  className: 'rounded-full px-5 py-2.5 font-bold shadow-sm',
                })}
              >
                <FilePlus2 size={17} />
                {vi ? 'Tạo CV' : 'Create CV'}
              </Link>
            </div>

            <CvDocumentsGrid locale={locale} documents={documents} />
          </section>

          {/* Card 2: CV đã tải lên (PDF dùng để nộp đơn) */}
          <section
            id="upload"
            className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-xs"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#0f172a]">
                  {vi ? 'CV PDF đã tải lên & sẵn sàng ứng tuyển' : 'Uploaded & Ready PDF CVs'}
                </h2>
                <p className="mt-1 text-sm text-[#64748b]">
                  {vi
                    ? `Tải trực tiếp tệp PDF có sẵn hoặc xuất PDF từ CV Studio phía trên (${files.length}/${CV_MAX_COUNT}).`
                    : `Upload your own PDF or publish from CV Studio above (${files.length}/${CV_MAX_COUNT}).`}
                </p>
              </div>
            </div>

            <div className="mb-6">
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
              <div className="space-y-3">
                {files.map((cv) => (
                  <article
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-white px-4 py-3.5"
                    key={cv.id}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                        <FileText size={19} />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-[#0f172a]">
                          {cv.originalName}
                        </h3>
                        <p className="text-xs text-[#64748b]">
                          {formatFileSize(cv.size, locale)} ·{' '}
                          {formatDate(cv.createdAt, vi ? 'vi' : 'en')}
                          {cv.isDefault && (
                            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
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
              <p className="rounded-xl border border-dashed border-[#cbd5e1] px-4 py-6 text-center text-sm text-[#64748b]">
                {vi
                  ? 'Chưa có tệp PDF nào. Tải CV lên hoặc bấm "Lưu & Xuất PDF" trong CV Studio để dùng khi nộp đơn.'
                  : 'No PDF CVs yet. Upload a PDF or publish one from CV Studio to apply for jobs.'}
              </p>
            )}

            <p className="mt-4 text-xs text-[#64748b]">
              {vi
                ? 'CV PDF được lưu riêng tư và chỉ chia sẻ với nhà tuyển dụng khi bạn nộp đơn. Link tải xuống hết hạn sau 60 giây.'
                : 'PDF CVs are stored privately and shared only when you apply. Download links expire after 60 seconds.'}
            </p>
          </section>
        </div>

        {/* Sidebar phải giống TopCV */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-xs">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-200 bg-emerald-50 text-base font-extrabold text-emerald-800">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#64748b]">
                  {vi ? 'Chào bạn trở lại,' : 'Welcome back,'}
                </p>
                <p className="truncate text-base font-extrabold text-[#0f172a]">{user.name}</p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 size={11} />
                  {vi ? 'Tài khoản ứng viên' : 'Candidate account'}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#f1f5f9] py-4">
              <div className="rounded-xl bg-[#f8fafc] p-3 text-center">
                <div className="text-xl font-extrabold text-emerald-700">
                  {documents.length}/{CV_DOCUMENT_MAX_COUNT}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[#64748b]">
                  {vi ? 'CV thiết kế' : 'Studio CVs'}
                </div>
              </div>
              <div className="rounded-xl bg-[#f8fafc] p-3 text-center">
                <div className="text-xl font-extrabold text-[#0f172a]">
                  {files.length}/{CV_MAX_COUNT}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[#64748b]">
                  {vi ? 'PDF ứng tuyển' : 'Apply PDFs'}
                </div>
              </div>
            </div>

            <nav className="mt-4 space-y-1.5" aria-label={vi ? 'Lối tắt CV' : 'CV shortcuts'}>
              <Link
                href={`/${locale}/cv/templates`}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#1e293b] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
              >
                <Layers size={16} className="text-emerald-700" />
                {vi ? 'Thư viện mẫu CV chuẩn 2026' : 'Browse 2026 CV templates'}
              </Link>
              <Link
                href={`/${locale}/cv/templates?mode=canvas`}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#1e293b] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
              >
                <PenTool size={16} className="text-emerald-700" />
                {vi ? 'Tự tạo CV dạng Canvas' : 'Freeform Canvas designer'}
              </Link>
              <Link
                href={`/${locale}/candidate/profile`}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#1e293b] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
              >
                <UserRound size={16} className="text-emerald-700" />
                {vi ? 'Cập nhật Hồ sơ của tôi' : 'Update my profile'}
              </Link>
              <Link
                href={`/${locale}/candidate/recommended-jobs`}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#1e293b] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
              >
                <Sparkles size={16} className="text-emerald-700" />
                {vi ? 'Gợi ý việc làm phù hợp' : 'Recommended internships'}
              </Link>
              <a
                href="#upload"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#1e293b] transition-colors hover:bg-emerald-50 hover:text-emerald-800"
              >
                <Upload size={16} className="text-emerald-700" />
                {vi ? 'Tải CV PDF có sẵn lên' : 'Upload existing PDF'}
              </a>
            </nav>
          </div>
        </aside>
      </div>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'vi' ? 'Quản lý CV' : 'CV Studio',
    robots: { index: false, follow: false },
  };
}
