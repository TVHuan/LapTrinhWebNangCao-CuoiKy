'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  FilePlus2,
  Layers,
  PenTool,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { CvDocumentMode, type CvDocument, type Locale } from '@ltwnc/shared/client';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { buttonVariants } from '@/components/ui/button';
import { deleteCvDocumentAction, duplicateCvDocumentAction } from '../actions';
import { CvPaper } from './cv-paper';
import { CvAiReviewButton } from '@/features/ai/components/cv-ai-review-modal';
import { formatDateTime } from '@/lib/format-date';

const CV_PAGE_SIZE = 2;

export function CvDocumentsGrid({
  locale,
  documents,
  compact = false,
}: {
  locale: Locale;
  documents: CvDocument[];
  compact?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const vi = locale === 'vi';

  const handleDuplicate = (id: string) => {
    setBusyId(id);
    startTransition(async () => {
      const res = await duplicateCvDocumentAction(locale, id);
      setBusyId(null);
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.error);
      }
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const { id } = deleteTarget;
    setBusyId(id);
    setDeleteTarget(null);
    startTransition(async () => {
      const res = await deleteCvDocumentAction(locale, id);
      setBusyId(null);
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.error);
      }
    });
  };

  if (!documents.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-6 py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <FilePlus2 size={24} />
        </div>
        <h3 className="text-base font-bold text-[#0f172a]">
          {vi ? 'Bạn chưa tạo CV nào trên InternPath' : 'You have not created any CV yet'}
        </h3>
        <p className="mt-1 max-w-md text-sm text-[#64748b]">
          {vi
            ? 'Chọn từ các mẫu CV chuyên nghiệp chuẩn ATS hoặc tự thiết kế theo phong cách Canvas để tạo dấu ấn với nhà tuyển dụng.'
            : 'Choose from ATS-ready templates or design freely on our A4 Canvas to stand out.'}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href={`/${locale}/cv/templates`} className="btn btn-primary">
            <Layers size={16} />
            {vi ? 'Chọn mẫu CV có sẵn' : 'Browse CV templates'}
          </Link>
          <Link href={`/${locale}/cv/templates?mode=canvas`} className="btn btn-outline">
            <PenTool size={16} />
            {vi ? 'Tự thiết kế Canvas' : 'Start Canvas builder'}
          </Link>
        </div>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(documents.length / CV_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * CV_PAGE_SIZE;
  const visibleDocuments = documents.slice(startIndex, startIndex + CV_PAGE_SIZE);
  const endIndex = startIndex + visibleDocuments.length;

  return (
    <div>
      <div
        className={
          compact
            ? 'grid grid-cols-1 gap-4 sm:grid-cols-2'
            : 'grid grid-cols-1 gap-5 sm:grid-cols-2'
        }
      >
        {visibleDocuments.map((doc) => {
          const isBusy = pending && busyId === doc.id;
          return (
            <article
              key={doc.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm transition-all hover:border-emerald-300 hover:shadow-md"
            >
              <Link
                href={`/${locale}/cv/builder/${doc.id}`}
                className={`relative flex items-start justify-center overflow-hidden bg-[#f1f5f9] pt-3 ${
                  compact ? 'h-[230px]' : 'h-[310px]'
                }`}
              >
                <div className="pointer-events-none shadow-[0_8px_24px_rgba(15,23,42,0.12)] transition-transform duration-200 group-hover:scale-[1.02]">
                  <CvPaper
                    mode={doc.mode}
                    templateKey={doc.templateKey}
                    locale={doc.locale}
                    theme={doc.theme}
                    content={doc.content}
                    canvasBlocks={doc.canvasBlocks}
                    scale={compact ? 0.26 : 0.34}
                  />
                </div>

                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0f172a] shadow-sm">
                    {doc.mode === CvDocumentMode.CANVAS ? (
                      <>
                        <PenTool size={11} className="text-emerald-700" />
                        Canvas
                      </>
                    ) : (
                      <>
                        <Layers size={11} className="text-emerald-700" />
                        Template
                      </>
                    )}
                  </span>
                  {doc.publishedCvFile && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                      <CheckCircle2 size={11} />
                      {doc.publishedCvFile.isDefault
                        ? vi
                          ? 'CV chính'
                          : 'Default CV'
                        : vi
                          ? 'Đã xuất PDF'
                          : 'PDF Ready'}
                    </span>
                  )}
                </div>
              </Link>

              <div
                className={`flex flex-1 flex-col justify-between ${compact ? 'gap-2.5 p-3' : 'gap-3 p-4'}`}
              >
                <div>
                  <h3
                    className={`truncate font-bold text-[#0f172a] ${compact ? 'text-sm' : 'text-base'}`}
                    title={doc.title}
                  >
                    {doc.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64748b]">
                    {vi ? 'Cập nhật: ' : 'Updated: '}
                    {formatDateTime(doc.updatedAt, vi ? 'vi' : 'en')}
                  </p>
                </div>

                <div
                  className={`flex flex-wrap items-center border-t border-[#f1f5f9] ${compact ? 'gap-1.5 pt-2.5' : 'gap-2 pt-3'}`}
                >
                  <Link
                    href={`/${locale}/cv/builder/${doc.id}`}
                    className={buttonVariants({
                      variant: 'primary',
                      size: 'sm',
                      className: compact ? 'flex-1 py-1.5 text-xs' : 'flex-1 py-2',
                    })}
                  >
                    <Edit3 size={compact ? 13 : 14} />
                    {vi ? 'Chỉnh sửa' : 'Edit'}
                  </Link>
                  <CvAiReviewButton locale={locale} cvDocumentId={doc.id} compact />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDuplicate(doc.id)}
                    title={vi ? 'Nhân bản CV' : 'Duplicate CV'}
                    aria-label={vi ? `Nhân bản ${doc.title}` : `Duplicate ${doc.title}`}
                    className="inline-flex items-center justify-center rounded-lg border border-[#e2e8f0] bg-white p-2 text-[#475569] transition-colors hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
                  >
                    <Copy size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setDeleteTarget({ id: doc.id, title: doc.title })}
                    title={vi ? 'Xóa CV' : 'Delete CV'}
                    aria-label={vi ? `Xoá ${doc.title}` : `Delete ${doc.title}`}
                    className="inline-flex items-center justify-center rounded-lg border border-[#f1d4ce] bg-[#fff3f1] p-2 text-[#a22e22] transition-colors hover:bg-[#fee2e2] disabled:opacity-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label={vi ? 'Phân trang danh sách CV' : 'CV list pagination'}
          className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f5f9] pt-4"
        >
          <p className="mb-0 text-xs text-[#64748b]">
            {vi
              ? `Hiển thị ${startIndex + 1}–${endIndex} / ${documents.length} CV`
              : `Showing ${startIndex + 1}–${endIndex} of ${documents.length} CVs`}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              aria-label={vi ? 'Trang trước' : 'Previous page'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#334155] transition-colors hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft size={15} />
            </button>
            {Array.from({ length: totalPages }, (_, index) => {
              const pageNumber = index + 1;
              const isCurrent = pageNumber === safePage;
              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-[#0f5d4e] text-white shadow-xs'
                      : 'border border-[#e2e8f0] bg-white text-[#334155] hover:border-emerald-300 hover:text-emerald-700'
                  }`}
                >
                  {pageNumber}
                </button>
              );
            })}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              aria-label={vi ? 'Trang sau' : 'Next page'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#334155] transition-colors hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </nav>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={vi ? 'Xóa bản thiết kế CV?' : 'Delete CV design?'}
        description={
          deleteTarget
            ? vi
              ? `Bạn có chắc muốn xóa "${deleteTarget.title}"? Nếu CV này đã nộp đơn, bản PDF trong đơn vẫn được giữ nguyên.`
              : `Are you sure you want to delete "${deleteTarget.title}"? Any PDF already attached to submitted applications will be preserved.`
            : undefined
        }
        confirmLabel={vi ? 'Xóa CV' : 'Delete'}
        cancelLabel={vi ? 'Hủy' : 'Cancel'}
        destructive
        loading={pending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
