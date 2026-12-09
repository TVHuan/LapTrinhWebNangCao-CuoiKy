'use client';

import { useEffect, useRef, useState, useCallback, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/use-is-client';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  FolderOpen,
  PenLine,
  Send,
  UploadCloud,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { PublicJobDetail } from '@ltwnc/shared/client';
import type { JobContext } from './job-context';
import { fetchJobContext } from './job-context-client';
import { SaveJobHeartButton } from './save-job-heart';
import { candidateAction } from './actions';
import { validateCv } from './validation';
import { JobAiMatchPanel } from '@/features/ai/components/job-ai-match-panel';
import type { Locale } from '@/lib/routes';
import { dictionary } from '@/i18n/config';
import { formatFileSize } from '@/lib/format-size';
import { formatDate, formatDateTime } from '@/lib/format-date';

type CvChoice =
  | { kind: 'file'; cvFileId: string }
  | { kind: 'doc'; docId: string; cvFileId: string }
  | { kind: 'upload' };

export function JobActions({
  job,
  locale,
}: {
  job: Pick<PublicJobDetail, 'id' | 'slug' | 'skills' | 'isAcceptingApplications'> & {
    title?: string;
  };
  locale: Locale;
}) {
  const router = useRouter();
  const isClient = useIsClient();
  const [context, setContext] = useState<JobContext | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [choice, setChoice] = useState<CvChoice>({ kind: 'upload' });
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  // Đồng ý chia sẻ dữ liệu phải do ứng viên tự tick, không chọn sẵn.
  const [agreed, setAgreed] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [submitting, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoOpenedRef = useRef(false);

  const t = dictionary(locale);
  const vi = locale === 'vi';

  const initDefaultChoice = useCallback((ctx: JobContext) => {
    const docs = ctx.cvDocuments ?? [];
    const publishedIds = new Set(
      docs.map((d) => d.publishedCvFileId).filter((id): id is string => Boolean(id)),
    );
    const uploadedCvs = (ctx.cvs ?? []).filter((c) => !publishedIds.has(c.id));
    const defaultCv = uploadedCvs.find((c) => c.isDefault) ?? uploadedCvs[0];
    if (defaultCv) {
      setChoice({ kind: 'file', cvFileId: defaultCv.id });
      return;
    }
    const readyDoc = docs.find((d) => d.publishedCvFileId);
    if (readyDoc?.publishedCvFileId) {
      setChoice({ kind: 'doc', docId: readyDoc.id, cvFileId: readyDoc.publishedCvFileId });
      return;
    }
    setChoice({ kind: 'upload' });
  }, []);

  useEffect(() => {
    let active = true;
    fetchJobContext(locale, job.slug)
      .then((value) => {
        if (!active) return;
        setContext(value);
        initDefaultChoice(value);
        if (
          !autoOpenedRef.current &&
          typeof window !== 'undefined' &&
          new URLSearchParams(window.location.search).get('apply') === '1' &&
          value.role === 'CANDIDATE' &&
          !value.hasApplied &&
          value.isAcceptingApplications !== false &&
          job.isAcceptingApplications
        ) {
          autoOpenedRef.current = true;
          setModalOpen(true);
        }
      })
      .catch(() => {
        if (active)
          setContext({
            error: vi
              ? 'Không tải được trạng thái ứng tuyển. Vui lòng tải lại trang.'
              : 'Unable to load your application status. Please reload.',
          });
      });
    return () => {
      active = false;
    };
  }, [locale, job.slug, job.isAcceptingApplications, vi, initDefaultChoice]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, submitting]);

  const reload = useCallback(() => {
    void fetchJobContext(locale, job.slug)
      .then((value) => {
        setContext(value);
        initDefaultChoice(value);
      })
      .catch(() => {
        setContext({
          error: vi
            ? 'Không tải được trạng thái mới. Vui lòng tải lại trang.'
            : 'Unable to refresh your application status. Please reload.',
        });
      });
  }, [locale, job.slug, vi, initDefaultChoice]);

  if (!job.isAcceptingApplications || context?.isAcceptingApplications === false)
    return (
      <p className="notice mt-5">
        {vi
          ? 'Tin đã ngừng nhận đơn ứng tuyển.'
          : 'This opportunity is no longer accepting applications.'}
      </p>
    );
  if (!context)
    return (
      <p role="status" className="mt-5">
        {t.pending}
      </p>
    );
  if (context.error)
    return (
      <p role="alert" className="notice mt-5">
        {context.error}
      </p>
    );
  if (!context.role)
    return (
      <Link
        className="btn btn-primary mt-5 w-full"
        href={`/${locale}/login?returnTo=${encodeURIComponent(`/${locale}/jobs/${job.slug}`)}`}
      >
        {t.apply}
      </Link>
    );
  if (context.role !== 'CANDIDATE')
    return (
      <p className="notice mt-5">
        {vi
          ? 'Đăng nhập bằng tài khoản ứng viên để ứng tuyển.'
          : 'Sign in with a candidate account to apply.'}
      </p>
    );

  const personal = context;
  const cvDocuments = context.cvDocuments ?? [];
  const publishedDocFileIds = new Set(
    cvDocuments.map((d) => d.publishedCvFileId).filter((id): id is string => Boolean(id)),
  );
  // Tránh hiển thị trùng 2 lần một CV đã xuất bản từ CV Studio (đã có trong danh sách CV online).
  const cvs = (context.cvs ?? []).filter((cv) => !publishedDocFileIds.has(cv.id));

  const handleFilePick = (file: File | null) => {
    setSubmitError(null);
    if (!file) return;
    const err = validateCv(file, locale);
    if (err) {
      setSubmitError(err);
      return;
    }
    setUploadFile(file);
    setChoice({ kind: 'upload' });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    if (!agreed) {
      setSubmitError(
        vi
          ? 'Vui lòng đồng ý với Thỏa thuận sử dụng dữ liệu cá nhân trước khi nộp đơn.'
          : 'Please agree to the personal data usage terms before submitting.',
      );
      return;
    }

    const formData = new FormData();
    formData.set('coverLetter', coverLetter);

    if (choice.kind === 'upload') {
      if (!uploadFile) {
        setSubmitError(
          vi ? 'Vui lòng chọn tệp CV PDF từ máy tính.' : 'Please choose a PDF CV file to upload.',
        );
        return;
      }
      formData.set('file', uploadFile);
    } else {
      formData.set('cvFileId', choice.cvFileId);
    }

    startTransition(async () => {
      const result = await candidateAction(locale, 'apply', job.id, {}, formData);
      if (result.error) {
        setSubmitError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(result.success ?? (vi ? 'Đã gửi hồ sơ ứng tuyển.' : 'Application submitted.'));
      setModalOpen(false);
      if (result.applicationId) {
        router.push(`/${locale}/candidate/applications/${result.applicationId}`);
      } else {
        reload();
      }
    });
  };

  return (
    <div className="mt-5 space-y-3">
      {typeof personal.matchScore === 'number' && (
        <section className="job-match" aria-label={vi ? 'Độ khớp kỹ năng' : 'Skill match'}>
          <div className="job-match-heading">
            <strong>{personal.matchScore}%</strong>
            <span>{vi ? 'khớp kỹ năng' : 'skill match'}</span>
          </div>
          <p>
            {vi
              ? 'Dựa trên kỹ năng đã lưu trong hồ sơ.'
              : 'Based on the skills saved in your profile.'}
          </p>
          {personal.matchedSkillIds?.length ? (
            <ul className="job-matched-skills">
              {job.skills
                .filter((skill) => personal.matchedSkillIds?.includes(skill.id))
                .map((skill) => (
                  <li key={skill.id}>{skill.name}</li>
                ))}
            </ul>
          ) : (
            <Link className="text-link mt-2" href={`/${locale}/candidate/profile?step=skills`}>
              {vi ? 'Bổ sung kỹ năng' : 'Update skills'} →
            </Link>
          )}
        </section>
      )}

      {personal.hasApplied ? (
        <div className="mt-4 flex items-center gap-2.5">
          <p className="feedback !mt-0 flex-1">
            {vi ? 'Bạn đã ứng tuyển vào vị trí này.' : 'You have already applied to this position.'}{' '}
            <Link href={`/${locale}/candidate/applications`}>{t.applications} →</Link>
          </p>
          <SaveJobHeartButton
            jobId={job.id}
            locale={locale}
            controlledSaved={Boolean(personal.isSaved)}
            onToggled={() => reload()}
            size="md"
          />
        </div>
      ) : (
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setSubmitError(null);
              setModalOpen(true);
            }}
            className="btn btn-primary flex-1"
          >
            <Send size={16} />
            {vi ? 'Ứng tuyển ngay' : 'Apply now'}
          </button>
          <SaveJobHeartButton
            jobId={job.id}
            locale={locale}
            controlledSaved={Boolean(personal.isSaved)}
            onToggled={() => reload()}
            size="md"
          />
        </div>
      )}

      {/* TopCV-style Application Modal */}
      {modalOpen &&
        isClient &&
        // Portal ra body: khối aside cha là position: sticky (tạo stacking context riêng),
        // nếu render tại chỗ thì z-50 của modal vẫn nằm dưới header dính (z 30).
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            onClick={() => !submitting && setModalOpen(false)}
          >
            <div
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-[#e2e8f0] px-6 py-4">
                <div className="min-w-0 pr-4">
                  <h2 id="apply-modal-title" className="text-xl font-extrabold text-[#0f172a]">
                    {vi ? 'Ứng tuyển' : 'Apply for position'}
                  </h2>
                  {job.title && (
                    <p className="mt-0.5 truncate text-sm font-medium text-[#475569]">
                      {job.title}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setModalOpen(false)}
                  aria-label={vi ? 'Đóng' : 'Close'}
                  className="rounded-lg p-1.5 text-[#64748b] hover:bg-slate-100 hover:text-[#0f172a]"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Scrollable Body */}
              <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      <AlertCircle size={17} className="mt-0.5 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {/* Section 1: Chọn CV để ứng tuyển */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-sm font-bold text-[#0f172a]">
                        <FolderOpen size={17} className="text-emerald-700" />
                        {vi ? 'Chọn CV để ứng tuyển' : 'Select a CV to apply'}
                      </h3>
                      <Link
                        href={`/${locale}/cv/templates`}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        {vi ? '+ Tạo CV mới' : '+ Create new CV'}
                      </Link>
                    </div>

                    {/* Uploaded / Published PDF CVs */}
                    {cvs.map((cv) => {
                      const selected = choice.kind === 'file' && choice.cvFileId === cv.id;
                      return (
                        <label
                          key={cv.id}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3.5 transition-colors ${
                            selected
                              ? 'border-emerald-600 bg-emerald-50/40 ring-1 ring-emerald-600'
                              : 'border-[#e2e8f0] bg-white hover:border-emerald-300'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <input
                              type="radio"
                              name="cvChoice"
                              checked={selected}
                              onChange={() => setChoice({ kind: 'file', cvFileId: cv.id })}
                              className="h-4 w-4 accent-emerald-700"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-sm font-semibold text-[#0f172a]">
                                  {cv.originalName}
                                </span>
                                {cv.isDefault && (
                                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                                    {vi ? 'CV ứng tuyển mặc định' : 'Default CV'}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-[#64748b]">
                                PDF · {formatFileSize(cv.size, locale)} ·{' '}
                                {formatDate(cv.createdAt, vi ? 'vi' : 'en')}
                              </p>
                            </div>
                          </div>
                          <FileText size={18} className="shrink-0 text-emerald-700" />
                        </label>
                      );
                    })}

                    {/* CV Studio Online Documents */}
                    {cvDocuments.map((doc) => {
                      const hasPdf = Boolean(doc.publishedCvFileId);
                      const selected = choice.kind === 'doc' && choice.docId === doc.id;
                      return (
                        <div
                          key={doc.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 transition-colors ${
                            selected
                              ? 'border-emerald-600 bg-emerald-50/40 ring-1 ring-emerald-600'
                              : 'border-[#e2e8f0] bg-white hover:border-emerald-300'
                          }`}
                        >
                          <label
                            className={`flex min-w-0 flex-1 items-center gap-3 ${hasPdf ? 'cursor-pointer' : 'opacity-70'}`}
                          >
                            <input
                              type="radio"
                              name="cvChoice"
                              disabled={!hasPdf}
                              checked={selected}
                              onChange={() => {
                                if (doc.publishedCvFileId) {
                                  setChoice({
                                    kind: 'doc',
                                    docId: doc.id,
                                    cvFileId: doc.publishedCvFileId,
                                  });
                                }
                              }}
                              className="h-4 w-4 accent-emerald-700"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-sm font-semibold text-[#0f172a]">
                                  {doc.title}
                                </span>
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#334155]">
                                  {vi ? 'CV online' : 'Online CV'}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs italic text-[#64748b]">
                                {vi ? 'Cập nhật: ' : 'Updated: '}
                                {formatDateTime(doc.updatedAt, vi ? 'vi' : 'en')}
                              </p>
                            </div>
                          </label>
                          {!hasPdf ? (
                            <Link
                              href={`/${locale}/cv/builder/${doc.id}`}
                              className="shrink-0 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                            >
                              {vi ? 'Xuất PDF để dùng' : 'Export PDF'}
                            </Link>
                          ) : (
                            <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                          )}
                        </div>
                      );
                    })}

                    {/* Direct Upload PDF Option (TopCV dashed dropzone) */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        handleFilePick(e.dataTransfer.files?.[0] ?? null);
                      }}
                      onClick={() => setChoice({ kind: 'upload' })}
                      className={`cursor-pointer rounded-xl border border-dashed p-5 transition-colors ${
                        dragOver || choice.kind === 'upload'
                          ? 'border-emerald-600 bg-emerald-50/40'
                          : 'border-[#cbd5e1] bg-[#fafaf7] hover:border-emerald-400'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="cvChoice"
                          checked={choice.kind === 'upload'}
                          onChange={() => setChoice({ kind: 'upload' })}
                          className="mt-1 h-4 w-4 accent-emerald-700"
                        />
                        <div className="flex-1 text-center">
                          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#0f172a]">
                            <UploadCloud size={20} className="text-emerald-700" />
                            <span>
                              {vi
                                ? 'Tải lên CV từ máy tính, chọn hoặc kéo thả'
                                : 'Upload CV from your computer, pick or drag & drop'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#64748b]">
                            {vi
                              ? 'Hỗ trợ định dạng .pdf có kích thước dưới 5 MB'
                              : 'Supports .pdf format up to 5 MB'}
                          </p>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
                          />
                          <div className="mt-3 flex flex-col items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setChoice({ kind: 'upload' });
                                fileInputRef.current?.click();
                              }}
                              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
                            >
                              {vi ? 'Chọn CV' : 'Choose CV'}
                            </button>
                            {uploadFile && (
                              <span className="text-xs font-semibold text-emerald-800">
                                ✓ {uploadFile.name} ({formatFileSize(uploadFile.size, locale)})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section 1.5: AI Job Match Evaluation for the currently selected CV */}
                  <JobAiMatchPanel
                    locale={locale}
                    jobId={job.id}
                    cvDocumentId={choice.kind === 'doc' ? choice.docId : undefined}
                    cvFileId={choice.kind === 'file' ? choice.cvFileId : undefined}
                    uploadFile={choice.kind === 'upload' ? uploadFile : null}
                  />

                  {/* Section 2: Thư giới thiệu */}
                  <div>
                    <label
                      htmlFor="apply-cover-letter"
                      className="mb-2 flex items-center gap-2 text-sm font-bold text-[#0f172a]"
                    >
                      <PenLine size={16} className="text-emerald-700" />
                      <span>{vi ? 'Thư giới thiệu' : 'Cover letter'}</span>
                      <span className="text-xs font-normal text-[#64748b]">
                        ({vi ? 'Không bắt buộc' : 'Optional'})
                      </span>
                    </label>
                    <textarea
                      id="apply-cover-letter"
                      rows={4}
                      maxLength={3000}
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder={
                        vi
                          ? 'Viết giới thiệu ngắn gọn về bản thân (điểm mạnh, dự án nổi bật) và lý do bạn muốn ứng tuyển vị trí này...'
                          : 'Introduce yourself briefly and explain why you are excited about this internship...'
                      }
                      className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>

                  {/* Section 3: Lưu ý an toàn */}
                  <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 text-xs leading-relaxed text-[#475569]">
                    <div className="mb-1.5 flex items-center gap-1.5 font-bold text-red-600">
                      <AlertCircle size={14} />
                      <span>{vi ? 'Lưu ý:' : 'Important notice:'}</span>
                    </div>
                    <p>
                      {vi
                        ? '1. InternPath khuyên tất cả các bạn hãy luôn cẩn trọng trong quá trình tìm việc thực tập và chủ động nghiên cứu thông tin công ty, vị trí tuyển dụng trước khi ứng tuyển.'
                        : '1. InternPath advises candidates to carefully review company details and job descriptions before applying.'}
                    </p>
                    <p className="mt-1">
                      {vi
                        ? '2. CV và hồ sơ của bạn tại thời điểm nộp sẽ được lưu làm bản chụp cố định gửi tới nhà tuyển dụng.'
                        : '2. Your selected CV and profile at submission time are stored as a fixed snapshot for the employer.'}
                    </p>
                  </div>
                </div>

                {/* Sticky Footer (NO AI checkbox, only data usage consent + Submit) */}
                <div className="space-y-3 border-t border-[#e2e8f0] bg-white px-6 py-4">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#334155]">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-emerald-700"
                    />
                    <span>
                      {vi
                        ? 'Tôi đã đọc và đồng ý với "Thỏa thuận sử dụng dữ liệu cá nhân" của Nhà tuyển dụng.'
                        : 'I have read and agree to the employer’s Personal Data Usage Agreement.'}
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <Send size={16} />
                    {submitting
                      ? vi
                        ? 'Đang gửi hồ sơ...'
                        : 'Submitting...'
                      : vi
                        ? 'Nộp hồ sơ ứng tuyển'
                        : 'Submit application'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
