'use client';

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  FileText,
  Heading,
  Image as ImageIcon,
  List,
  Minus,
  Phone,
  Square,
  Trash2,
  Type,
} from 'lucide-react';
import { CvCanvasBlockType, type CvCanvasBlock, type Locale } from '@ltwnc/shared/client';

function uid() {
  return `blk-${Math.random().toString(36).slice(2, 8)}`;
}

export function CanvasToolboxPanel({
  locale,
  primaryColor,
  selectedBlock,
  onAddBlock,
  onUpdateBlock,
  onDuplicateBlock,
  onDeleteBlock,
}: {
  locale: Locale;
  primaryColor: string;
  selectedBlock: CvCanvasBlock | null;
  onAddBlock: (block: CvCanvasBlock) => void;
  onUpdateBlock: (block: CvCanvasBlock) => void;
  onDuplicateBlock: (id: string) => void;
  onDeleteBlock: (id: string) => void;
}) {
  const vi = locale === 'vi';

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
        zIndex: 4,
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
        zIndex: 4,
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
        zIndex: 4,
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
        zIndex: 4,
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
        zIndex: 4,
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
        zIndex: 4,
        title: 'CV',
        imageUrl: '',
        style: { borderRadius: 64, borderColor: primaryColor, backgroundColor: '#334155' },
      }),
    },
    {
      label: vi ? 'Khối nền' : 'Shape',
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
        zIndex: 3,
        style: { borderColor: primaryColor },
      }),
    },
  ];

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white p-4">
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

      <hr className="my-5 border-[#e2e8f0]" />

      {selectedBlock ? (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              {vi ? 'Thuộc tính khối đang chọn' : 'Selected block'}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title={vi ? 'Đưa lên trên' : 'Bring forward'}
                onClick={() =>
                  onUpdateBlock({
                    ...selectedBlock,
                    zIndex: Math.min(90, selectedBlock.zIndex + 1),
                  })
                }
                className="rounded border border-[#e2e8f0] p-1 text-[#475569] hover:bg-slate-50"
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                title={vi ? 'Đưa xuống dưới' : 'Send backward'}
                onClick={() =>
                  onUpdateBlock({
                    ...selectedBlock,
                    zIndex: Math.max(0, selectedBlock.zIndex - 1),
                  })
                }
                className="rounded border border-[#e2e8f0] p-1 text-[#475569] hover:bg-slate-50"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                title={vi ? 'Nhân bản khối' : 'Duplicate block'}
                onClick={() => onDuplicateBlock(selectedBlock.id)}
                className="rounded border border-[#e2e8f0] p-1 text-[#475569] hover:bg-slate-50"
              >
                <Copy size={13} />
              </button>
              <button
                type="button"
                title={vi ? 'Xóa khối' : 'Delete block'}
                onClick={() => onDeleteBlock(selectedBlock.id)}
                className="rounded border border-[#f1d4ce] bg-[#fff3f1] p-1 text-[#a22e22] hover:bg-[#fee2e2]"
              >
                <Trash2 size={13} />
              </button>
            </div>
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

          {selectedBlock.type === CvCanvasBlockType.AVATAR && (
            <label className="block text-[11px] font-semibold text-[#475569]">
              {vi ? 'URL ảnh đại diện' : 'Avatar image URL'}
              <input
                type="url"
                placeholder="https://..."
                value={selectedBlock.imageUrl ?? ''}
                onChange={(e) => onUpdateBlock({ ...selectedBlock, imageUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-1.5 text-xs"
              />
            </label>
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
                    style: { ...selectedBlock.style, borderRadius: Number(e.target.value) || 0 },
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
              {vi ? 'Căn lề' : 'Alignment'}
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
        <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-4 text-center text-xs text-[#64748b]">
          {vi
            ? 'Nhấp vào bất kỳ khối nào trên trang A4 để kéo thả vị trí, thay đổi kích thước (góc dưới phải) hoặc chỉnh màu sắc, nội dung.'
            : 'Click any block on the A4 canvas to drag, resize from the bottom-right corner, or edit its content and styles.'}
        </div>
      )}
    </div>
  );
}
