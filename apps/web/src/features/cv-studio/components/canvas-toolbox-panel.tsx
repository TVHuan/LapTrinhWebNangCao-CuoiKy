'use client';

import { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Download,
  Eraser,
  FileJson,
  FileText,
  Heading,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  List,
  Minus,
  Phone,
  Square,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { CvCanvasBlockType, type CvCanvasBlock, type Locale } from '@ltwnc/shared/client';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { compressImageToDataUrl } from '../canvas-io';
import { A4_HEIGHT, A4_WIDTH } from './cv-paper';

function uid() {
  return `blk-${Math.random().toString(36).slice(2, 8)}`;
}

function blockTypeLabel(block: CvCanvasBlock, vi: boolean): string {
  if (block.title?.trim()) return block.title.trim();
  switch (block.type) {
    case CvCanvasBlockType.HEADING:
      return vi ? 'Tiêu đề' : 'Heading';
    case CvCanvasBlockType.SECTION:
      return vi ? 'Mục CV' : 'Section';
    case CvCanvasBlockType.TEXT:
      return block.text?.trim().slice(0, 24) || (vi ? 'Đoạn văn' : 'Text');
    case CvCanvasBlockType.CONTACT:
      return vi ? 'Liên hệ' : 'Contact';
    case CvCanvasBlockType.SKILLS:
      return vi ? 'Kỹ năng' : 'Skills';
    case CvCanvasBlockType.AVATAR:
      return vi ? 'Ảnh đại diện' : 'Avatar';
    case CvCanvasBlockType.SHAPE:
      return block.imageUrl
        ? vi
          ? 'Ảnh / Nền Canva'
          : 'Image / Canva BG'
        : vi
          ? 'Khối nền'
          : 'Shape';
    case CvCanvasBlockType.DIVIDER:
      return vi ? 'Đường kẻ' : 'Divider';
  }
}

export function CanvasToolboxPanel({
  locale,
  primaryColor,
  blocks,
  selectedBlock,
  onSelectBlock,
  onAddBlock,
  onUpdateBlock,
  onDuplicateBlock,
  onDeleteBlock,
  onImportCanvaImage,
  onImportTemplateJson,
  onExportTemplateJson,
  onClearCanvas,
}: {
  locale: Locale;
  primaryColor: string;
  blocks: CvCanvasBlock[];
  selectedBlock: CvCanvasBlock | null;
  onSelectBlock: (id: string | null) => void;
  onAddBlock: (block: CvCanvasBlock) => void;
  onUpdateBlock: (block: CvCanvasBlock) => void;
  onDuplicateBlock: (id: string) => void;
  onDeleteBlock: (id: string) => void;
  onImportCanvaImage: (file: File) => Promise<void>;
  onImportTemplateJson: (file: File) => Promise<void>;
  onExportTemplateJson: () => void;
  onClearCanvas: () => void;
}) {
  const vi = locale === 'vi';
  const [tab, setTab] = useState<'design' | 'layers'>('design');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const canvaImgInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const blockImgInputRef = useRef<HTMLInputElement>(null);

  const maxZ = blocks.reduce((acc, b) => Math.max(acc, b.zIndex), 1);

  const presets: { label: string; Icon: typeof Type; create: () => CvCanvasBlock }[] = [
    {
      label: vi ? 'Tiêu đề' : 'Heading',
      Icon: Heading,
      create: () => ({
        id: uid(),
        type: CvCanvasBlockType.HEADING,
        x: 64,
        y: 64,
        w: 360,
        h: 76,
        zIndex: Math.min(90, maxZ + 1),
        title: vi ? 'Họ và tên' : 'Full Name',
        text: vi ? 'Vị trí ứng tuyển' : 'Target Position',
        style: {
          textColor: '#0f172a',
          fontSize: 26,
          fontWeight: 'bold',
          align: 'left',
          padding: 4,
        },
      }),
    },
    {
      label: vi ? 'Mục CV' : 'Section',
      Icon: FileText,
      create: () => ({
        id: uid(),
        type: CvCanvasBlockType.SECTION,
        x: 64,
        y: 200,
        w: 440,
        h: 160,
        zIndex: Math.min(90, maxZ + 1),
        title: vi ? 'KINH NGHIỆM / DỰ ÁN' : 'EXPERIENCE / PROJECTS',
        text: vi
          ? '- Mô tả kinh nghiệm hoặc dự án nổi bật của bạn tại đây.'
          : '- Describe your key achievements and impact here.',
        style: { textColor: '#1e293b', borderColor: primaryColor, fontSize: 13, padding: 8 },
      }),
    },
    {
      label: vi ? 'Đoạn văn' : 'Text',
      Icon: Type,
      create: () => ({
        id: uid(),
        type: CvCanvasBlockType.TEXT,
        x: 64,
        y: 140,
        w: 320,
        h: 100,
        zIndex: Math.min(90, maxZ + 1),
        title: '',
        text: vi ? 'Nhập nội dung văn bản...' : 'Enter text here...',
        style: { textColor: '#1e293b', fontSize: 13, padding: 6 },
      }),
    },
    {
      label: vi ? 'Liên hệ' : 'Contact',
      Icon: Phone,
      create: () => ({
        id: uid(),
        type: CvCanvasBlockType.CONTACT,
        x: 40,
        y: 180,
        w: 220,
        h: 150,
        zIndex: Math.min(90, maxZ + 1),
        title: vi ? 'LIÊN HỆ' : 'CONTACT',
        items: ['0912 345 678', 'email@example.com', 'Hà Nội'],
        style: { textColor: '#1e293b', fontSize: 12, padding: 8 },
      }),
    },
    {
      label: vi ? 'Kỹ năng' : 'Skills',
      Icon: List,
      create: () => ({
        id: uid(),
        type: CvCanvasBlockType.SKILLS,
        x: 40,
        y: 360,
        w: 220,
        h: 180,
        zIndex: Math.min(90, maxZ + 1),
        title: vi ? 'KỸ NĂNG' : 'SKILLS',
        items: ['TypeScript (4/5)', 'React / Next.js (4/5)', 'NestJS (4/5)'],
        style: { textColor: '#1e293b', fontSize: 12, padding: 8 },
      }),
    },
    {
      label: vi ? 'Ảnh đại diện' : 'Avatar',
      Icon: ImageIcon,
      create: () => ({
        id: uid(),
        type: CvCanvasBlockType.AVATAR,
        x: 64,
        y: 40,
        w: 112,
        h: 112,
        zIndex: Math.min(90, maxZ + 1),
        title: 'CV',
        imageUrl: '',
        style: { borderRadius: 64, borderColor: primaryColor, backgroundColor: '#334155' },
      }),
    },
    {
      label: vi ? 'Khối nền / Ảnh' : 'Shape / Image',
      Icon: Square,
      create: () => ({
        id: uid(),
        type: CvCanvasBlockType.SHAPE,
        x: 32,
        y: 32,
        w: 240,
        h: 220,
        zIndex: 1,
        style: { backgroundColor: '#f1f5f9', borderRadius: 12 },
      }),
    },
    {
      label: vi ? 'Đường kẻ' : 'Divider',
      Icon: Minus,
      create: () => ({
        id: uid(),
        type: CvCanvasBlockType.DIVIDER,
        x: 64,
        y: 300,
        w: 440,
        h: 16,
        zIndex: Math.min(90, maxZ + 1),
        style: { borderColor: primaryColor },
      }),
    },
  ];

  const handleBlockImageUpload = async (file: File) => {
    if (!selectedBlock) return;
    setUploadingImage(true);
    try {
      const isAvatar = selectedBlock.type === CvCanvasBlockType.AVATAR;
      const { dataUrl } = await compressImageToDataUrl(
        file,
        isAvatar ? 400 : A4_WIDTH,
        isAvatar ? 400 : A4_HEIGHT,
        0.82,
      );
      onUpdateBlock({ ...selectedBlock, imageUrl: dataUrl });
      toast.success(vi ? 'Đã tải ảnh lên khối thành công.' : 'Image uploaded to block.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : vi ? 'Không thể tải ảnh.' : 'Upload failed.',
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const sortedLayers = [...blocks].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Hidden file inputs */}
      <input
        ref={canvaImgInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void onImportCanvaImage(f);
        }}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void onImportTemplateJson(f);
        }}
      />
      <input
        ref={blockImgInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void handleBlockImageUpload(f);
        }}
      />

      {/* Tabs: Design vs Layers */}
      <div className="grid grid-cols-2 border-b border-[#e2e8f0] bg-[#f8fafc] p-1.5">
        <button
          type="button"
          onClick={() => setTab('design')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
            tab === 'design'
              ? 'bg-white text-emerald-800 shadow-xs'
              : 'text-[#64748b] hover:text-[#0f172a]'
          }`}
        >
          <Square size={13} />
          {vi ? 'Thiết kế' : 'Design'}
        </button>
        <button
          type="button"
          onClick={() => setTab('layers')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
            tab === 'layers'
              ? 'bg-white text-emerald-800 shadow-xs'
              : 'text-[#64748b] hover:text-[#0f172a]'
          }`}
        >
          <Layers size={13} />
          {vi ? `Lớp (${blocks.length})` : `Layers (${blocks.length})`}
        </button>
      </div>

      {tab === 'layers' ? (
        <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
          {sortedLayers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-5 text-center text-xs text-[#64748b]">
              {vi ? 'Canvas đang trống. Hãy thêm khối ở tab Thiết kế.' : 'Canvas is empty.'}
            </div>
          ) : (
            sortedLayers.map((block) => {
              const active = selectedBlock?.id === block.id;
              return (
                <div
                  key={block.id}
                  onClick={() => onSelectBlock(block.id)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition-colors ${
                    active
                      ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950'
                      : 'border-[#e2e8f0] bg-white text-[#334155] hover:bg-[#f8fafc]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{blockTypeLabel(block, vi)}</div>
                    <div className="text-[10px] text-[#64748b]">
                      {block.type} · z:{block.zIndex} · {Math.round(block.w)}×{Math.round(block.h)}
                    </div>
                  </div>
                  <div
                    className="flex shrink-0 items-center gap-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      title={vi ? 'Đưa lên' : 'Up'}
                      aria-label={vi ? 'Đưa lên' : 'Up'}
                      onClick={() =>
                        onUpdateBlock({ ...block, zIndex: Math.min(90, block.zIndex + 1) })
                      }
                      className="rounded p-1 text-[#475569] hover:bg-slate-100"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      title={vi ? 'Đưa xuống' : 'Down'}
                      aria-label={vi ? 'Đưa xuống' : 'Down'}
                      onClick={() =>
                        onUpdateBlock({ ...block, zIndex: Math.max(0, block.zIndex - 1) })
                      }
                      className="rounded p-1 text-[#475569] hover:bg-slate-100"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      title={vi ? 'Nhân bản' : 'Duplicate'}
                      aria-label={vi ? 'Nhân bản' : 'Duplicate'}
                      onClick={() => onDuplicateBlock(block.id)}
                      className="rounded p-1 text-[#475569] hover:bg-slate-100"
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      type="button"
                      title={vi ? 'Xóa' : 'Delete'}
                      aria-label={vi ? 'Xóa' : 'Delete'}
                      onClick={() => onDeleteBlock(block.id)}
                      className="rounded p-1 text-[#b91c1c] hover:bg-red-50"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4">
          {/* Import / Export Canva & JSON Templates */}
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-900">
              {vi ? 'Import / Xuất mẫu Canvas' : 'Import / Export Templates'}
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => canvaImgInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-2.5 py-2 text-[11px] font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <ImagePlus size={13} className="shrink-0" />
                <span className="truncate">{vi ? 'Mẫu Canva (Ảnh)' : 'Canva Image'}</span>
              </button>
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-2 text-[11px] font-bold text-[#334155] transition-colors hover:border-emerald-400 hover:text-emerald-800"
              >
                <FileJson size={13} className="shrink-0" />
                <span className="truncate">{vi ? 'Import .json' : 'Import .json'}</span>
              </button>
              <button
                type="button"
                onClick={onExportTemplateJson}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#334155] transition-colors hover:border-emerald-400 hover:text-emerald-800"
              >
                <Download size={12} className="shrink-0" />
                <span className="truncate">{vi ? 'Xuất mẫu .json' : 'Export .json'}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-[#f1d4ce] bg-[#fff5f5] px-2.5 py-1.5 text-[11px] font-semibold text-[#b91c1c] transition-colors hover:bg-[#fee2e2]"
              >
                <Eraser size={12} className="shrink-0" />
                <span className="truncate">{vi ? 'Xóa trắng' : 'Clear all'}</span>
              </button>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-[#475569]">
              {vi
                ? 'Xuất nền CV từ Canva (PNG/JPG) rồi Import lên đây để chèn chữ, kéo thả tự do. Hoặc dùng file .json để chia sẻ mẫu.'
                : 'Export a CV background from Canva (PNG/JPG) and import it here to place freeform text blocks, or share .json templates.'}
            </p>
          </div>

          <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#64748b]">
            {vi ? 'Thêm khối vào Canvas' : 'Add Canvas block'}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {presets.map(({ label, Icon, create }) => (
              <button
                key={label}
                type="button"
                onClick={() => onAddBlock(create())}
                className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-xs font-semibold text-[#1e293b] transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
              >
                <Icon size={15} className="shrink-0 text-emerald-700" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          <hr className="my-4 border-[#e2e8f0]" />

          {selectedBlock ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  {vi ? 'Thuộc tính khối' : 'Selected block'}
                </h3>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title={vi ? 'Đưa lên trên cùng' : 'Bring to front'}
                    aria-label={vi ? 'Đưa lên trên cùng' : 'Bring to front'}
                    onClick={() =>
                      onUpdateBlock({ ...selectedBlock, zIndex: Math.min(90, maxZ + 1) })
                    }
                    className="rounded border border-[#e2e8f0] p-1 text-[#475569] hover:bg-slate-50"
                  >
                    <ArrowUpToLine size={12} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Đưa lên 1 lớp' : 'Bring forward'}
                    aria-label={vi ? 'Đưa lên 1 lớp' : 'Bring forward'}
                    onClick={() =>
                      onUpdateBlock({
                        ...selectedBlock,
                        zIndex: Math.min(90, selectedBlock.zIndex + 1),
                      })
                    }
                    className="rounded border border-[#e2e8f0] p-1 text-[#475569] hover:bg-slate-50"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Đưa xuống 1 lớp' : 'Send backward'}
                    aria-label={vi ? 'Đưa xuống 1 lớp' : 'Send backward'}
                    onClick={() =>
                      onUpdateBlock({
                        ...selectedBlock,
                        zIndex: Math.max(0, selectedBlock.zIndex - 1),
                      })
                    }
                    className="rounded border border-[#e2e8f0] p-1 text-[#475569] hover:bg-slate-50"
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Đưa xuống dưới cùng' : 'Send to back'}
                    aria-label={vi ? 'Đưa xuống dưới cùng' : 'Send to back'}
                    onClick={() => onUpdateBlock({ ...selectedBlock, zIndex: 0 })}
                    className="rounded border border-[#e2e8f0] p-1 text-[#475569] hover:bg-slate-50"
                  >
                    <ArrowDownToLine size={12} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Nhân bản (Ctrl+D)' : 'Duplicate (Ctrl+D)'}
                    aria-label={vi ? 'Nhân bản (Ctrl+D)' : 'Duplicate (Ctrl+D)'}
                    onClick={() => onDuplicateBlock(selectedBlock.id)}
                    className="rounded border border-[#e2e8f0] p-1 text-[#475569] hover:bg-slate-50"
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Xóa (Delete)' : 'Delete'}
                    aria-label={vi ? 'Xóa (Delete)' : 'Delete'}
                    onClick={() => onDeleteBlock(selectedBlock.id)}
                    className="rounded border border-[#f1d4ce] bg-[#fff3f1] p-1 text-[#a22e22] hover:bg-[#fee2e2]"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {/* 1-click Canva Alignment Bar on A4 */}
              <div>
                <span className="block text-[11px] font-semibold text-[#475569]">
                  {vi ? 'Căn vị trí trên trang A4' : 'Align to page'}
                </span>
                <div className="mt-1 grid grid-cols-6 gap-1 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-1">
                  <button
                    type="button"
                    title={vi ? 'Căn mép trái trang' : 'Align left'}
                    aria-label={vi ? 'Căn mép trái trang' : 'Align left'}
                    onClick={() => onUpdateBlock({ ...selectedBlock, x: 0 })}
                    className="flex items-center justify-center rounded py-1 text-[#475569] hover:bg-white hover:text-emerald-700"
                  >
                    <AlignStartVertical size={14} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Căn giữa ngang' : 'Align center X'}
                    aria-label={vi ? 'Căn giữa ngang' : 'Align center X'}
                    onClick={() =>
                      onUpdateBlock({
                        ...selectedBlock,
                        x: Math.max(0, Math.round((A4_WIDTH - selectedBlock.w) / 2)),
                      })
                    }
                    className="flex items-center justify-center rounded py-1 text-[#475569] hover:bg-white hover:text-emerald-700"
                  >
                    <AlignCenterVertical size={14} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Căn mép phải trang' : 'Align right'}
                    aria-label={vi ? 'Căn mép phải trang' : 'Align right'}
                    onClick={() =>
                      onUpdateBlock({
                        ...selectedBlock,
                        x: Math.max(0, A4_WIDTH - selectedBlock.w),
                      })
                    }
                    className="flex items-center justify-center rounded py-1 text-[#475569] hover:bg-white hover:text-emerald-700"
                  >
                    <AlignEndVertical size={14} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Căn mép trên trang' : 'Align top'}
                    aria-label={vi ? 'Căn mép trên trang' : 'Align top'}
                    onClick={() => onUpdateBlock({ ...selectedBlock, y: 0 })}
                    className="flex items-center justify-center rounded py-1 text-[#475569] hover:bg-white hover:text-emerald-700"
                  >
                    <AlignStartHorizontal size={14} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Căn giữa dọc' : 'Align center Y'}
                    aria-label={vi ? 'Căn giữa dọc' : 'Align center Y'}
                    onClick={() =>
                      onUpdateBlock({
                        ...selectedBlock,
                        y: Math.max(0, Math.round((A4_HEIGHT - selectedBlock.h) / 2)),
                      })
                    }
                    className="flex items-center justify-center rounded py-1 text-[#475569] hover:bg-white hover:text-emerald-700"
                  >
                    <AlignCenterHorizontal size={14} />
                  </button>
                  <button
                    type="button"
                    title={vi ? 'Căn mép dưới trang' : 'Align bottom'}
                    aria-label={vi ? 'Căn mép dưới trang' : 'Align bottom'}
                    onClick={() =>
                      onUpdateBlock({
                        ...selectedBlock,
                        y: Math.max(0, A4_HEIGHT - selectedBlock.h),
                      })
                    }
                    className="flex items-center justify-center rounded py-1 text-[#475569] hover:bg-white hover:text-emerald-700"
                  >
                    <AlignEndHorizontal size={14} />
                  </button>
                </div>
              </div>

              {/* Position & Dimensions (X, Y, W, H) */}
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    ['X', 'x', 0, A4_WIDTH],
                    ['Y', 'y', 0, A4_HEIGHT],
                    ['W', 'w', 20, A4_WIDTH],
                    ['H', 'h', 8, A4_HEIGHT],
                  ] as const
                ).map(([label, key, min, max]) => (
                  <label key={key} className="block text-[10px] font-semibold text-[#64748b]">
                    {label}
                    <input
                      type="number"
                      min={min}
                      max={max}
                      value={Math.round(selectedBlock[key])}
                      onChange={(e) => {
                        const val = Math.max(min, Math.min(max, Number(e.target.value) || min));
                        onUpdateBlock({ ...selectedBlock, [key]: val });
                      }}
                      className="mt-0.5 w-full rounded border border-[#cbd5e1] px-1.5 py-1 text-xs text-[#0f172a]"
                    />
                  </label>
                ))}
              </div>

              {selectedBlock.type !== CvCanvasBlockType.SHAPE &&
                selectedBlock.type !== CvCanvasBlockType.DIVIDER && (
                  <label className="block text-[11px] font-semibold text-[#475569]">
                    {vi ? 'Tiêu đề khối' : 'Block title'}
                    <input
                      type="text"
                      value={selectedBlock.title ?? ''}
                      onChange={(e) => onUpdateBlock({ ...selectedBlock, title: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-1.5 text-xs"
                    />
                  </label>
                )}

              {(selectedBlock.type === CvCanvasBlockType.HEADING ||
                selectedBlock.type === CvCanvasBlockType.TEXT ||
                selectedBlock.type === CvCanvasBlockType.SECTION) && (
                <label className="block text-[11px] font-semibold text-[#475569]">
                  {vi ? 'Nội dung' : 'Content'}
                  <textarea
                    rows={4}
                    value={selectedBlock.text ?? ''}
                    onChange={(e) => onUpdateBlock({ ...selectedBlock, text: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-1.5 text-xs"
                  />
                </label>
              )}

              {(selectedBlock.type === CvCanvasBlockType.CONTACT ||
                selectedBlock.type === CvCanvasBlockType.SKILLS) && (
                <label className="block text-[11px] font-semibold text-[#475569]">
                  {vi ? 'Danh sách (mỗi dòng 1 mục)' : 'Items (one per line)'}
                  <textarea
                    rows={5}
                    value={(selectedBlock.items ?? []).join('\n')}
                    onChange={(e) =>
                      onUpdateBlock({
                        ...selectedBlock,
                        items: e.target.value.split('\n'),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-1.5 text-xs"
                  />
                </label>
              )}

              {(selectedBlock.type === CvCanvasBlockType.AVATAR ||
                selectedBlock.type === CvCanvasBlockType.SHAPE) && (
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-[#475569]">
                    {selectedBlock.type === CvCanvasBlockType.AVATAR
                      ? vi
                        ? 'Ảnh đại diện'
                        : 'Avatar image'
                      : vi
                        ? 'Ảnh nền / hình chèn'
                        : 'Block image'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => blockImgInputRef.current?.click()}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      <Upload size={13} />
                      {uploadingImage
                        ? vi
                          ? 'Đang xử lý...'
                          : 'Processing...'
                        : vi
                          ? 'Tải ảnh từ máy'
                          : 'Upload image'}
                    </button>
                    {selectedBlock.imageUrl && (
                      <button
                        type="button"
                        onClick={() => onUpdateBlock({ ...selectedBlock, imageUrl: '' })}
                        className="rounded-lg border border-[#cbd5e1] px-2 py-1.5 text-xs text-[#64748b] hover:bg-slate-50"
                      >
                        {vi ? 'Gỡ' : 'Clear'}
                      </button>
                    )}
                  </div>
                  <input
                    type="url"
                    placeholder={vi ? 'Hoặc dán URL ảnh https://...' : 'Or paste image URL...'}
                    value={
                      selectedBlock.imageUrl?.startsWith('data:')
                        ? ''
                        : (selectedBlock.imageUrl ?? '')
                    }
                    onChange={(e) => onUpdateBlock({ ...selectedBlock, imageUrl: e.target.value })}
                    className="w-full rounded-lg border border-[#cbd5e1] px-2.5 py-1.5 text-xs"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-[11px] font-semibold text-[#475569]">
                  {vi ? 'Màu nền' : 'Background'}
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="color"
                      value={selectedBlock.style.backgroundColor || '#ffffff'}
                      onChange={(e) =>
                        onUpdateBlock({
                          ...selectedBlock,
                          style: { ...selectedBlock.style, backgroundColor: e.target.value },
                        })
                      }
                      className="h-7 w-9 cursor-pointer rounded border border-[#cbd5e1]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBlock({
                          ...selectedBlock,
                          style: { ...selectedBlock.style, backgroundColor: undefined },
                        })
                      }
                      className="text-[11px] text-[#64748b] underline"
                    >
                      {vi ? 'Trong suốt' : 'Clear'}
                    </button>
                  </div>
                </label>

                <label className="block text-[11px] font-semibold text-[#475569]">
                  {vi ? 'Màu chữ / viền' : 'Text / Border'}
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="color"
                      value={
                        selectedBlock.type === CvCanvasBlockType.DIVIDER ||
                        selectedBlock.type === CvCanvasBlockType.SECTION
                          ? selectedBlock.style.borderColor || primaryColor
                          : selectedBlock.style.textColor || '#0f172a'
                      }
                      onChange={(e) =>
                        onUpdateBlock({
                          ...selectedBlock,
                          style:
                            selectedBlock.type === CvCanvasBlockType.DIVIDER
                              ? { ...selectedBlock.style, borderColor: e.target.value }
                              : selectedBlock.type === CvCanvasBlockType.SECTION
                                ? { ...selectedBlock.style, borderColor: e.target.value }
                                : { ...selectedBlock.style, textColor: e.target.value },
                        })
                      }
                      className="h-7 w-9 cursor-pointer rounded border border-[#cbd5e1]"
                    />
                  </div>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="block text-[11px] font-semibold text-[#475569]">
                  {vi ? 'Cỡ chữ' : 'Font px'}
                  <input
                    type="number"
                    min={9}
                    max={48}
                    value={selectedBlock.style.fontSize ?? 13}
                    onChange={(e) =>
                      onUpdateBlock({
                        ...selectedBlock,
                        style: { ...selectedBlock.style, fontSize: Number(e.target.value) || 13 },
                      })
                    }
                    className="mt-1 w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                  />
                </label>
                <label className="block text-[11px] font-semibold text-[#475569]">
                  {vi ? 'Bo góc' : 'Radius'}
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={selectedBlock.style.borderRadius ?? 0}
                    onChange={(e) =>
                      onUpdateBlock({
                        ...selectedBlock,
                        style: {
                          ...selectedBlock.style,
                          borderRadius: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="mt-1 w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                  />
                </label>
                <label className="block text-[11px] font-semibold text-[#475569]">
                  Padding
                  <input
                    type="number"
                    min={0}
                    max={48}
                    value={selectedBlock.style.padding ?? 0}
                    onChange={(e) =>
                      onUpdateBlock({
                        ...selectedBlock,
                        style: { ...selectedBlock.style, padding: Number(e.target.value) || 0 },
                      })
                    }
                    className="mt-1 w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                  />
                </label>
              </div>

              <div>
                <span className="block text-[11px] font-semibold text-[#475569]">
                  {vi ? 'Căn lề chữ' : 'Text alignment'}
                </span>
                <div className="mt-1 inline-flex rounded-lg border border-[#cbd5e1] bg-[#f8fafc] p-0.5">
                  {(
                    [
                      ['left', AlignLeft],
                      ['center', AlignCenter],
                      ['right', AlignRight],
                    ] as const
                  ).map(([align, Icon]) => (
                    <button
                      key={align}
                      type="button"
                      onClick={() =>
                        onUpdateBlock({
                          ...selectedBlock,
                          style: { ...selectedBlock.style, align },
                        })
                      }
                      className={`rounded-md px-2.5 py-1 ${
                        (selectedBlock.style.align ?? 'left') === align
                          ? 'bg-emerald-700 text-white'
                          : 'text-[#475569] hover:text-[#0f172a]'
                      }`}
                    >
                      <Icon size={14} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-4 text-center text-xs leading-relaxed text-[#64748b]">
              {vi
                ? 'Nhấp vào khối trên trang A4 để kéo thả, căn gióng tự động, kéo 8 tay cầm hoặc nhấp đúp để sửa chữ trực tiếp. Dùng Ctrl+C / Ctrl+V / Ctrl+D / Delete.'
                : 'Click any block on A4 to drag with smart guides, resize with 8 handles, or double-click to edit inline. Supports Ctrl+C / Ctrl+V / Ctrl+D / Delete.'}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        onCancel={() => setConfirmClearOpen(false)}
        title={vi ? 'Xóa trắng toàn bộ Canvas?' : 'Clear entire Canvas?'}
        description={
          vi
            ? 'Tất cả các khối hiện tại trên trang Canvas sẽ bị xóa (bạn vẫn có thể nhấn Ctrl+Z để hoàn tác).'
            : 'All blocks on the Canvas will be removed (you can still press Ctrl+Z to undo).'
        }
        confirmLabel={vi ? 'Xóa trắng' : 'Clear all'}
        cancelLabel={vi ? 'Hủy' : 'Cancel'}
        destructive
        onConfirm={() => {
          onClearCanvas();
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
}
