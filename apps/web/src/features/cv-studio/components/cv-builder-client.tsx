'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Grid,
  Layers,
  PenTool,
  Redo2,
  Save,
  Send,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  CvDocumentMode,
  type CvCanvasBlock,
  type CvDocument,
  type CvStructuredContent,
  type CvTheme,
  type Locale,
} from '@ltwnc/shared/client';
import { fetchProfileForCvSyncAction, publishCvPdfAction, saveCvDocumentAction } from '../actions';
import {
  compressImageToDataUrl,
  createCanvaBackgroundBlock,
  exportCanvasTemplateJson,
  parseCanvasTemplateJson,
} from '../canvas-io';
import { exportElementToPdfFile, triggerBrowserDownload } from '../pdf-export';
import { useUnsavedChangesWarning } from '@/hooks/use-unsaved-changes-warning';
import { contentToCanvasBlocks, profileToCvContent } from '../templates';
import { CanvasStage } from './canvas-stage';
import { CanvasToolboxPanel } from './canvas-toolbox-panel';
import { CvPaper } from './cv-paper';
import { TemplateEditorPanel } from './template-editor-panel';
import { CvAiReviewButton } from '@/features/ai/components/cv-ai-review-modal';

interface BuilderSnapshot {
  mode: CvDocumentMode;
  templateKey: string;
  theme: CvTheme;
  content: CvStructuredContent;
  canvasBlocks: CvCanvasBlock[];
}

export function CvBuilderClient({
  locale,
  initialDoc,
}: {
  locale: Locale;
  initialDoc: CvDocument;
}) {
  const vi = locale === 'vi';
  const [title, setTitle] = useState(initialDoc.title);
  const [docLocale, setDocLocale] = useState<Locale>(initialDoc.locale);
  const [state, setState] = useState<BuilderSnapshot>({
    mode: initialDoc.mode,
    templateKey: initialDoc.templateKey,
    theme: initialDoc.theme,
    content: initialDoc.content,
    canvasBlocks: initialDoc.canvasBlocks ?? [],
  });
  const [history, setHistory] = useState<BuilderSnapshot[]>([]);
  const [future, setFuture] = useState<BuilderSnapshot[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [clipboardBlock, setClipboardBlock] = useState<CvCanvasBlock | null>(null);
  const [zoom, setZoom] = useState(0.82);
  const [showGrid, setShowGrid] = useState(true);
  const [dirty, setDirty] = useState(false);
  useUnsavedChangesWarning(
    dirty,
    vi
      ? 'CV có thay đổi chưa lưu. Bạn vẫn muốn rời trang?'
      : 'You have unsaved changes to this CV. Leave without saving?',
  );
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [syncingProfile, setSyncingProfile] = useState(false);
  const [publishedFile, setPublishedFile] = useState(initialDoc.publishedCvFile);

  const exportRef = useRef<HTMLDivElement>(null);

  const pushState = useCallback(
    (next: BuilderSnapshot, commitHistory = true) => {
      if (commitHistory) {
        setHistory((prev) => [...prev.slice(-24), state]);
        setFuture([]);
      }
      setState(next);
      setDirty(true);
    },
    [state],
  );

  const handleUndo = useCallback(() => {
    if (!history.length) return;
    const prev = history[history.length - 1]!;
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [state, ...f.slice(0, 24)]);
    setState(prev);
    setDirty(true);
  }, [history, state]);

  const handleRedo = useCallback(() => {
    if (!future.length) return;
    const next = future[0]!;
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-24), state]);
    setState(next);
    setDirty(true);
  }, [future, state]);

  const duplicateBlockById = useCallback(
    (id: string) => {
      const src = state.canvasBlocks.find((b) => b.id === id);
      if (!src) return;
      const copy: CvCanvasBlock = {
        ...structuredClone(src),
        id: `blk-${Math.random().toString(36).slice(2, 8)}`,
        x: Math.min(700, src.x + 24),
        y: Math.min(1000, src.y + 24),
      };
      pushState({ ...state, canvasBlocks: [...state.canvasBlocks, copy] });
      setSelectedBlockId(copy.id);
    },
    [pushState, state],
  );

  const deleteBlockById = useCallback(
    (id: string) => {
      pushState({
        ...state,
        canvasBlocks: state.canvasBlocks.filter((b) => b.id !== id),
      });
      if (selectedBlockId === id) setSelectedBlockId(null);
    },
    [pushState, selectedBlockId, state],
  );

  const switchMode = (target: CvDocumentMode) => {
    if (target === state.mode) return;
    if (target === CvDocumentMode.CANVAS && state.canvasBlocks.length === 0) {
      const generated = contentToCanvasBlocks(state.content, state.theme, docLocale);
      pushState({ ...state, mode: CvDocumentMode.CANVAS, canvasBlocks: generated });
      toast.info(
        vi
          ? 'Đã chuyển nội dung CV sang các khối Canvas tự do.'
          : 'Converted CV content into freeform Canvas blocks.',
      );
      return;
    }
    pushState({ ...state, mode: target });
  };

  const handleSave = useCallback(async (): Promise<boolean> => {
    const trimmed = title.trim();
    if (!trimmed) {
      toast.error(vi ? 'Vui lòng nhập tên CV.' : 'Please enter a CV title.');
      return false;
    }
    setSaving(true);
    const res = await saveCvDocumentAction(locale, initialDoc.id, {
      title: trimmed,
      mode: state.mode,
      templateKey: state.templateKey,
      locale: docLocale,
      theme: state.theme,
      content: state.content,
      canvasBlocks: state.canvasBlocks,
    });
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return false;
    }
    setDirty(false);
    toast.success(vi ? 'Đã lưu CV thành công.' : 'CV saved successfully.');
    return true;
  }, [docLocale, initialDoc.id, locale, state, title, vi]);

  // Phím tắt chuẩn Canva: Ctrl+Z (Undo), Ctrl+Y / Ctrl+Shift+Z (Redo), Ctrl+S (Save),
  // Ctrl+D (Nhân bản khối), Delete/Backspace (Xóa khối), Mũi tên (Di chuyển khối), Escape (Bỏ chọn)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (mod && key === 's') {
        event.preventDefault();
        if (!saving) void handleSave();
        return;
      }

      if (isEditable) return;

      if (mod && key === 'z' && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
        return;
      }
      if ((mod && key === 'y') || (mod && key === 'z' && event.shiftKey)) {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (state.mode !== CvDocumentMode.CANVAS) return;

      if (mod && key === 'v' && clipboardBlock) {
        event.preventDefault();
        const pasted: CvCanvasBlock = {
          ...structuredClone(clipboardBlock),
          id: `blk-${Math.random().toString(36).slice(2, 8)}`,
          x: Math.min(700, clipboardBlock.x + 20),
          y: Math.min(1000, clipboardBlock.y + 20),
        };
        pushState({ ...state, canvasBlocks: [...state.canvasBlocks, pasted] });
        setSelectedBlockId(pasted.id);
        setClipboardBlock(pasted);
        return;
      }

      if (!selectedBlockId) return;

      if (mod && key === 'c') {
        const current = state.canvasBlocks.find((b) => b.id === selectedBlockId);
        if (current) {
          event.preventDefault();
          setClipboardBlock(structuredClone(current));
          toast.info(vi ? 'Đã sao chép khối (Ctrl+V để dán).' : 'Block copied (Ctrl+V to paste).');
        }
        return;
      }

      if (mod && key === 'd') {
        event.preventDefault();
        duplicateBlockById(selectedBlockId);
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        deleteBlockById(selectedBlockId);
        return;
      }
      if (event.key === 'Escape') {
        setSelectedBlockId(null);
        return;
      }
      if (
        event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight'
      ) {
        event.preventDefault();
        const step = event.shiftKey ? 8 : 1;
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
        pushState({
          ...state,
          canvasBlocks: state.canvasBlocks.map((b) =>
            b.id === selectedBlockId
              ? {
                  ...b,
                  x: Math.max(0, Math.min(794 - b.w, b.x + dx)),
                  y: Math.max(0, Math.min(1123 - b.h, b.y + dy)),
                }
              : b,
          ),
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    clipboardBlock,
    deleteBlockById,
    duplicateBlockById,
    handleRedo,
    handleSave,
    handleUndo,
    pushState,
    saving,
    selectedBlockId,
    state,
    vi,
  ]);

  const handleDownloadPdf = async () => {
    if (!exportRef.current) return;
    setExporting(true);
    try {
      const file = await exportElementToPdfFile(exportRef.current, title);
      triggerBrowserDownload(file);
      toast.success(vi ? 'Đã tải tệp PDF xuống máy.' : 'PDF downloaded.');
    } catch {
      toast.error(
        vi ? 'Không thể xuất PDF. Vui lòng thử lại.' : 'Failed to export PDF. Please try again.',
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePublishPdf = async () => {
    if (!exportRef.current) return;
    setPublishing(true);
    try {
      if (dirty) {
        const saved = await handleSave();
        if (!saved) {
          setPublishing(false);
          return;
        }
      }
      const file = await exportElementToPdfFile(exportRef.current, title);
      const fd = new FormData();
      fd.set('file', file, file.name);
      const res = await publishCvPdfAction(locale, initialDoc.id, fd);
      if (!res.ok) {
        toast.error(res.error);
      } else {
        setPublishedFile(res.document.publishedCvFile);
        toast.success(
          vi
            ? 'Đã xuất bản PDF vào thư viện CV! Bạn có thể dùng CV này để ứng tuyển ngay.'
            : 'PDF published to your CV library! Ready for job applications.',
        );
      }
    } catch {
      toast.error(vi ? 'Xuất bản PDF thất bại. Vui lòng thử lại.' : 'Failed to publish PDF.');
    } finally {
      setPublishing(false);
    }
  };

  const handleSyncProfile = async () => {
    setSyncingProfile(true);
    const res = await fetchProfileForCvSyncAction(locale);
    setSyncingProfile(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const nextContent = profileToCvContent(res.profile, res.user, docLocale, state.content);
    pushState({ ...state, content: nextContent });
    toast.success(vi ? 'Đã đồng bộ dữ liệu từ Hồ sơ của tôi.' : 'Synced from My Profile.');
  };

  const handleImportCanvaImage = async (file: File) => {
    try {
      const { dataUrl } = await compressImageToDataUrl(file);
      const bgBlock = createCanvaBackgroundBlock(dataUrl);
      const withoutOldBg = state.canvasBlocks.filter((b) => !b.id.startsWith('canva-bg-'));
      pushState({
        ...state,
        mode: CvDocumentMode.CANVAS,
        canvasBlocks: [bgBlock, ...withoutOldBg],
      });
      setSelectedBlockId(bgBlock.id);
      toast.success(
        vi
          ? 'Đã import ảnh mẫu Canva làm nền A4! Bạn có thể thêm chữ và kéo thả tự do lên trên.'
          : 'Imported Canva design as A4 background! Add and drag blocks freely on top.',
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : vi
            ? 'Không thể import ảnh Canva.'
            : 'Failed to import Canva image.',
      );
    }
  };

  const handleImportTemplateJson = async (file: File) => {
    try {
      const parsed = await parseCanvasTemplateJson(file);
      pushState({
        ...state,
        mode: CvDocumentMode.CANVAS,
        theme: parsed.theme ? { ...state.theme, ...parsed.theme } : state.theme,
        canvasBlocks: parsed.canvasBlocks,
      });
      setSelectedBlockId(null);
      toast.success(
        vi
          ? `Đã import mẫu Canvas (${parsed.canvasBlocks.length} khối).`
          : `Imported Canvas template (${parsed.canvasBlocks.length} blocks).`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : vi
            ? 'Không thể đọc file mẫu JSON.'
            : 'Invalid template JSON.',
      );
    }
  };

  const handleExportTemplateJson = () => {
    exportCanvasTemplateJson(title, state.theme, state.canvasBlocks);
    toast.success(vi ? 'Đã xuất file mẫu Canvas (.json).' : 'Exported Canvas template (.json).');
  };

  const handleClearCanvas = () => {
    pushState({ ...state, canvasBlocks: [] });
    setSelectedBlockId(null);
    toast.info(vi ? 'Đã xóa trắng trang Canvas.' : 'Cleared Canvas.');
  };

  const selectedBlock = state.canvasBlocks.find((b) => b.id === selectedBlockId) ?? null;

  return (
    <div className="flex flex-col bg-[#eef2f6] lg:h-[calc(100vh-72px)] lg:min-h-[680px]">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9e2ec] bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/${locale}/cv`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50"
          >
            <ArrowLeft size={14} />
            {vi ? 'Quản lý CV' : 'My CVs'}
          </Link>
          <input
            aria-label={vi ? 'Tên CV' : 'CV title'}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            className="min-w-[180px] max-w-[300px] rounded-lg border border-transparent bg-[#f8fafc] px-2.5 py-1.5 text-sm font-bold text-[#0f172a] focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
          {dirty && (
            <span className="hidden rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 sm:inline">
              {vi ? 'Chưa lưu' : 'Unsaved'}
            </span>
          )}
          {publishedFile && (
            <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 xl:inline-flex">
              <CheckCircle2 size={12} />
              {vi ? 'Đã sẵn sàng ứng tuyển' : 'Ready to apply'}
            </span>
          )}
        </div>

        {/* Center Mode Switcher & Undo/Redo */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#dce4e0] bg-[#f1f5f9] p-0.5">
            <button
              type="button"
              onClick={() => switchMode(CvDocumentMode.TEMPLATE)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                state.mode === CvDocumentMode.TEMPLATE
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0f172a]'
              }`}
            >
              <Layers size={13} />
              {vi ? 'Theo mẫu' : 'Template'}
            </button>
            <button
              type="button"
              onClick={() => switchMode(CvDocumentMode.CANVAS)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                state.mode === CvDocumentMode.CANVAS
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0f172a]'
              }`}
            >
              <PenTool size={13} />
              {vi ? 'Canvas tự do' : 'Canvas'}
            </button>
          </div>

          <div className="hidden items-center gap-1 border-l border-[#e2e8f0] pl-2 md:flex">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!history.length}
              title={vi ? 'Hoàn tác (Ctrl+Z)' : 'Undo (Ctrl+Z)'}
              aria-label={vi ? 'Hoàn tác (Ctrl+Z)' : 'Undo (Ctrl+Z)'}
              className="rounded-lg p-1.5 text-[#475569] hover:bg-slate-100 disabled:opacity-35"
            >
              <Undo2 size={15} />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!future.length}
              title={vi ? 'Làm lại (Ctrl+Y)' : 'Redo (Ctrl+Y)'}
              aria-label={vi ? 'Làm lại (Ctrl+Y)' : 'Redo (Ctrl+Y)'}
              className="rounded-lg p-1.5 text-[#475569] hover:bg-slate-100 disabled:opacity-35"
            >
              <Redo2 size={15} />
            </button>
            {state.mode === CvDocumentMode.CANVAS && (
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                title={vi ? 'Bật/tắt lưới căn gióng' : 'Toggle snap grid'}
                className={`rounded-lg p-1.5 ${
                  showGrid ? 'bg-emerald-50 text-emerald-700' : 'text-[#475569] hover:bg-slate-100'
                }`}
              >
                <Grid size={15} />
              </button>
            )}
          </div>

          <div className="hidden items-center gap-1 border-l border-[#e2e8f0] pl-2 lg:flex">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="rounded p-1.5 text-[#475569] hover:bg-slate-100"
            >
              <ZoomOut size={15} />
            </button>
            <span className="w-11 text-center text-xs font-semibold text-[#334155]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="rounded p-1.5 text-[#475569] hover:bg-slate-100"
            >
              <ZoomIn size={15} />
            </button>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <select
            aria-label={vi ? 'Ngôn ngữ CV' : 'CV Language'}
            value={docLocale}
            onChange={(e) => {
              setDocLocale(e.target.value as Locale);
              setDirty(true);
            }}
            className="rounded-lg border border-[#cbd5e1] bg-white px-2 py-1.5 text-xs font-semibold"
          >
            <option value="vi">VI</option>
            <option value="en">EN</option>
          </select>

          <CvAiReviewButton
            locale={locale}
            cvDocumentId={initialDoc.id}
            beforeAnalyze={dirty ? handleSave : undefined}
          />

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-bold text-[#0f172a] hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-50"
          >
            <Save size={14} />
            {saving ? (vi ? 'Đang lưu...' : 'Saving...') : vi ? 'Lưu CV' : 'Save'}
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-bold text-[#0f172a] hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-50"
          >
            <Download size={14} />
            {exporting ? (vi ? 'Đang xuất...' : 'Exporting...') : vi ? 'Tải PDF' : 'PDF'}
          </button>

          <button
            type="button"
            disabled={publishing}
            onClick={() => void handlePublishPdf()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50"
          >
            <Send size={14} />
            {publishing
              ? vi
                ? 'Đang xuất bản...'
                : 'Publishing...'
              : vi
                ? 'Lưu & Dùng ứng tuyển'
                : 'Publish for Apply'}
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="border-b border-[#d9e2ec] bg-white lg:min-h-0 lg:overflow-hidden lg:border-r lg:border-b-0">
          {state.mode === CvDocumentMode.TEMPLATE ? (
            <TemplateEditorPanel
              locale={locale}
              templateKey={state.templateKey}
              theme={state.theme}
              content={state.content}
              syncingProfile={syncingProfile}
              onChangeTemplate={(templateKey) => pushState({ ...state, templateKey })}
              onChangeTheme={(theme) => pushState({ ...state, theme })}
              onChangeContent={(content) => pushState({ ...state, content })}
              onSyncProfile={() => void handleSyncProfile()}
              onConvertToCanvas={() => switchMode(CvDocumentMode.CANVAS)}
            />
          ) : (
            <CanvasToolboxPanel
              locale={locale}
              primaryColor={state.theme.primaryColor}
              blocks={state.canvasBlocks}
              selectedBlock={selectedBlock}
              onSelectBlock={setSelectedBlockId}
              onAddBlock={(block) => {
                pushState({ ...state, canvasBlocks: [...state.canvasBlocks, block] });
                setSelectedBlockId(block.id);
              }}
              onUpdateBlock={(updated) =>
                pushState({
                  ...state,
                  canvasBlocks: state.canvasBlocks.map((b) => (b.id === updated.id ? updated : b)),
                })
              }
              onDuplicateBlock={duplicateBlockById}
              onDeleteBlock={deleteBlockById}
              onImportCanvaImage={handleImportCanvaImage}
              onImportTemplateJson={handleImportTemplateJson}
              onExportTemplateJson={handleExportTemplateJson}
              onClearCanvas={handleClearCanvas}
            />
          )}
        </aside>

        {/* Live A4 Preview / Interactive Canvas Stage */}
        <section className="flex min-h-[70vh] justify-center overflow-auto p-6 sm:p-8 lg:min-h-0">
          {state.mode === CvDocumentMode.CANVAS ? (
            <CanvasStage
              blocks={state.canvasBlocks}
              selectedId={selectedBlockId}
              theme={state.theme}
              zoom={zoom}
              showGrid={showGrid}
              onSelect={setSelectedBlockId}
              onChangeBlocks={(nextBlocks) =>
                pushState({ ...state, canvasBlocks: nextBlocks }, false)
              }
              onCommitDragHistory={(beforeBlocks) => {
                setHistory((prev) => [
                  ...prev.slice(-24),
                  { ...state, canvasBlocks: beforeBlocks },
                ]);
                setFuture([]);
              }}
              onDuplicateBlock={duplicateBlockById}
              onDeleteBlock={deleteBlockById}
            />
          ) : (
            <div className="h-fit shadow-[0_20px_50px_rgba(15,23,42,0.16)]">
              <CvPaper
                mode={CvDocumentMode.TEMPLATE}
                templateKey={state.templateKey}
                locale={docLocale}
                theme={state.theme}
                content={state.content}
                scale={zoom}
              />
            </div>
          )}
        </section>
      </div>

      {/* Hidden 1:1 A4 surface used exclusively for crisp PDF export */}
      <div
        aria-hidden="true"
        style={{ position: 'fixed', left: -9999, top: 0, pointerEvents: 'none' }}
      >
        <div ref={exportRef}>
          <CvPaper
            mode={state.mode}
            templateKey={state.templateKey}
            locale={docLocale}
            theme={state.theme}
            content={state.content}
            canvasBlocks={state.canvasBlocks}
            scale={1}
          />
        </div>
      </div>
    </div>
  );
}
