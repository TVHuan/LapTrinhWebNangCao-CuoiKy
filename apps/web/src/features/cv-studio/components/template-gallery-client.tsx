'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import {
  Award,
  Box,
  Compass,
  Eye,
  GraduationCap,
  LayoutGrid,
  Layers,
  PenTool,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CvDocumentMode, CvTemplateStyle, type Locale } from '@ltwnc/shared/client';
import { createCvFromTemplateAction } from '../actions';
import {
  CV_TEMPLATES,
  contentToCanvasBlocks,
  createSampleCvContent,
  type CvTemplateDefinition,
} from '../templates';
import { CvPaper } from './cv-paper';
import { createPortal } from 'react-dom';

type FilterValue = 'ALL' | 'CANVAS' | CvTemplateStyle;

export function TemplateGalleryClient({
  locale,
  initialStyle,
  initialMode,
  isCandidate,
}: {
  locale: Locale;
  initialStyle?: string;
  initialMode?: string;
  isCandidate: boolean;
}) {
  const router = useRouter();
  const vi = locale === 'vi';
  const [filter, setFilter] = useState<FilterValue>(() => {
    if (initialMode === 'canvas') return 'CANVAS';
    if (
      initialStyle &&
      (Object.values(CvTemplateStyle) as string[]).includes(initialStyle.toUpperCase())
    ) {
      return initialStyle.toUpperCase() as CvTemplateStyle;
    }
    return 'ALL';
  });
  const [previewLocale, setPreviewLocale] = useState<Locale>(locale);
  const [previewTpl, setPreviewTpl] = useState<CvTemplateDefinition | null>(null);
  const [creatingKey, setCreatingKey] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const sampleContent = useMemo(() => createSampleCvContent(previewLocale), [previewLocale]);

  const pills: { value: FilterValue; label: string; Icon: typeof LayoutGrid }[] = [
    { value: 'ALL', label: vi ? 'Tất cả' : 'All', Icon: LayoutGrid },
    { value: CvTemplateStyle.SIMPLE, label: vi ? 'Đơn giản' : 'Simple', Icon: Box },
    {
      value: CvTemplateStyle.PROFESSIONAL,
      label: vi ? 'Chuyên nghiệp' : 'Professional',
      Icon: Star,
    },
    { value: CvTemplateStyle.MODERN, label: vi ? 'Hiện đại' : 'Modern', Icon: Layers },
    { value: CvTemplateStyle.IMPRESSIVE, label: vi ? 'Ấn tượng' : 'Impressive', Icon: Compass },
    { value: CvTemplateStyle.HARVARD, label: 'Harvard', Icon: GraduationCap },
    { value: CvTemplateStyle.ATS, label: 'ATS', Icon: Award },
    { value: 'CANVAS', label: vi ? 'Canvas tự do' : 'Canvas', Icon: PenTool },
  ];

  const filtered = useMemo(() => {
    if (filter === 'ALL') return CV_TEMPLATES;
    if (filter === 'CANVAS') return CV_TEMPLATES.filter((t) => t.mode === CvDocumentMode.CANVAS);
    return CV_TEMPLATES.filter((t) => t.mode === CvDocumentMode.TEMPLATE && t.style === filter);
  }, [filter]);

  const handleUseTemplate = (tpl: CvTemplateDefinition, forceCanvas = false) => {
    if (!isCandidate) {
      const returnTo = `/${locale}/cv/templates${forceCanvas ? '?mode=canvas' : `?style=${tpl.style}`}`;
      router.push(`/${locale}/login?returnTo=${encodeURIComponent(returnTo)}`);
      return;
    }
    setCreatingKey(tpl.key);
    startTransition(async () => {
      const res = await createCvFromTemplateAction(locale, tpl.key, forceCanvas);
      setCreatingKey(null);
      if (res && !res.ok && res.error) {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {pills.map(({ value, label, Icon }) => {
            const active = filter === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all ${
                  active
                    ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                    : 'border-[#dce4e0] bg-white text-[#334155] hover:border-emerald-400 hover:text-emerald-700'
                }`}
              >
                <Icon size={15} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 rounded-full border border-[#dce4e0] bg-white px-3 py-1.5 text-sm">
          <span className="text-xs font-medium text-[#64748b]">
            {vi ? 'Ngôn ngữ mẫu:' : 'Sample language:'}
          </span>
          <select
            aria-label={vi ? 'Ngôn ngữ mẫu CV' : 'Template preview language'}
            value={previewLocale}
            onChange={(e) => setPreviewLocale(e.target.value as Locale)}
            className="bg-transparent text-sm font-semibold text-[#0f172a] outline-none"
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tpl) => {
          const isBusy = pending && creatingKey === tpl.key;
          const previewBlocks =
            tpl.mode === CvDocumentMode.CANVAS
              ? contentToCanvasBlocks(sampleContent, tpl.defaultTheme, previewLocale)
              : [];

          return (
            <article
              key={tpl.key}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm transition-all hover:border-emerald-400 hover:shadow-lg"
            >
              <div className="relative flex h-[360px] items-start justify-center overflow-hidden bg-gradient-to-b from-[#f1f5f9] to-[#e2e8f0]/60 pt-4">
                <div className="pointer-events-none shadow-[0_12px_28px_rgba(15,23,42,0.16)] transition-transform duration-200 group-hover:scale-[1.02]">
                  <CvPaper
                    mode={tpl.mode}
                    templateKey={tpl.key}
                    locale={previewLocale}
                    theme={tpl.defaultTheme}
                    content={sampleContent}
                    canvasBlocks={previewBlocks}
                    scale={0.39}
                  />
                </div>

                {tpl.badge && (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white shadow-sm">
                    <Sparkles size={12} />
                    {tpl.badge[locale]}
                  </span>
                )}

                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-900/45 opacity-0 backdrop-blur-[1px] transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => setPreviewTpl(tpl)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#0f172a] shadow hover:bg-slate-100"
                  >
                    <Eye size={14} />
                    {vi ? 'Xem trước' : 'Preview'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleUseTemplate(tpl)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isBusy
                      ? vi
                        ? 'Đang tạo...'
                        : 'Creating...'
                      : vi
                        ? 'Dùng mẫu này'
                        : 'Use template'}
                  </button>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div>
                  <h2 className="text-base font-bold text-[#0f172a]">{tpl.name[locale]}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748b]">
                    {tpl.description[locale]}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleUseTemplate(tpl)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {isBusy
                      ? vi
                        ? 'Đang khởi tạo...'
                        : 'Creating...'
                      : vi
                        ? 'Dùng mẫu này'
                        : 'Use template'}
                  </button>
                  {tpl.mode === CvDocumentMode.TEMPLATE && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleUseTemplate(tpl, true)}
                      title={vi ? 'Mở ở chế độ Canvas tự do' : 'Open in freeform Canvas mode'}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#dce4e0] bg-white px-3 py-2.5 text-xs font-semibold text-[#334155] transition-colors hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-60"
                    >
                      <PenTool size={13} />
                      Canvas
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {previewTpl &&
        typeof document !== 'undefined' &&
        // Portal ra body để modal không bị kẹt trong stacking context của khối cha.
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={previewTpl.name[locale]}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
            onClick={() => setPreviewTpl(null)}
          >
            <div
              className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-3.5">
                <div>
                  <h3 className="text-base font-bold text-[#0f172a]">{previewTpl.name[locale]}</h3>
                  <p className="text-xs text-[#64748b]">{previewTpl.description[locale]}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => handleUseTemplate(previewTpl)}
                    className="btn btn-primary !min-h-9 !px-4 !py-1.5 !text-xs"
                  >
                    {vi ? 'Dùng mẫu này' : 'Use this template'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTpl(null)}
                    aria-label={vi ? 'Đóng' : 'Close'}
                    className="rounded-lg p-2 text-[#64748b] hover:bg-slate-100"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="flex justify-center overflow-auto bg-[#e2e8f0] p-6">
                <div className="shadow-xl">
                  <CvPaper
                    mode={previewTpl.mode}
                    templateKey={previewTpl.key}
                    locale={previewLocale}
                    theme={previewTpl.defaultTheme}
                    content={sampleContent}
                    canvasBlocks={
                      previewTpl.mode === CvDocumentMode.CANVAS
                        ? contentToCanvasBlocks(
                            sampleContent,
                            previewTpl.defaultTheme,
                            previewLocale,
                          )
                        : []
                    }
                    scale={0.78}
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
