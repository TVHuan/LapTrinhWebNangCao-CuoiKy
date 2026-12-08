'use client';

import { CvCanvasBlockType, type CvCanvasBlock, type CvTheme } from '@ltwnc/shared/client';
import { A4_HEIGHT, A4_WIDTH } from './components/cv-paper';

export interface CanvasTemplateFile {
  version: 1;
  name?: string;
  theme?: Partial<CvTheme>;
  canvasBlocks: CvCanvasBlock[];
}

/** Xuất bố cục Canvas hiện tại ra file `.internpath-cv.json` để lưu trữ / chia sẻ / import lại. */
export function exportCanvasTemplateJson(
  title: string,
  theme: CvTheme,
  canvasBlocks: CvCanvasBlock[],
): void {
  const payload: CanvasTemplateFile = {
    version: 1,
    name: title,
    theme,
    canvasBlocks,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const slug =
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s-_]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 60) || 'canvas-template';
  anchor.href = url;
  anchor.download = `${slug}.internpath-cv.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Đọc và kiểm tra file mẫu Canvas `.json`. */
export async function parseCanvasTemplateJson(file: File): Promise<CanvasTemplateFile> {
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('File mẫu vượt quá 2 MB.');
  }
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<CanvasTemplateFile>;
  if (!parsed || !Array.isArray(parsed.canvasBlocks)) {
    throw new Error('File JSON không đúng định dạng mẫu Canvas (thiếu danh sách canvasBlocks).');
  }
  const allowedTypes = new Set<string>(Object.values(CvCanvasBlockType));
  const sanitized: CvCanvasBlock[] = parsed.canvasBlocks.slice(0, 60).map((b, idx) => {
    const type = allowedTypes.has(String(b?.type))
      ? (b.type as CvCanvasBlockType)
      : CvCanvasBlockType.TEXT;
    return {
      id: typeof b?.id === 'string' && b.id.trim() ? b.id.slice(0, 64) : `imp-${idx + 1}`,
      type,
      x: Math.max(0, Math.min(1200, Number(b?.x) || 0)),
      y: Math.max(0, Math.min(2400, Number(b?.y) || 0)),
      w: Math.max(20, Math.min(1200, Number(b?.w) || 240)),
      h: Math.max(8, Math.min(2000, Number(b?.h) || 80)),
      zIndex: Math.max(0, Math.min(100, Math.round(Number(b?.zIndex) || 1))),
      title: typeof b?.title === 'string' ? b.title.slice(0, 200) : undefined,
      text: typeof b?.text === 'string' ? b.text.slice(0, 4000) : undefined,
      items: Array.isArray(b?.items)
        ? b.items.slice(0, 30).map((x) => String(x).slice(0, 300))
        : undefined,
      imageUrl: typeof b?.imageUrl === 'string' ? b.imageUrl.slice(0, 600_000) : undefined,
      style: b?.style && typeof b.style === 'object' ? b.style : {},
    };
  });

  return {
    version: 1,
    name: typeof parsed.name === 'string' ? parsed.name.slice(0, 160) : undefined,
    theme: parsed.theme && typeof parsed.theme === 'object' ? parsed.theme : undefined,
    canvasBlocks: sanitized,
  };
}

/**
 * Nén ảnh mẫu thiết kế từ Canva (PNG/JPG/WebP) về chuẩn A4 (794x1123) hoặc avatar nhỏ gọn,
 * trả về Data URL nhẹ (~70–180 KB) để lưu mượt và xuất PDF không lỗi CORS.
 */
export function compressImageToDataUrl(
  file: File,
  maxWidth = A4_WIDTH,
  maxHeight = A4_HEIGHT,
  quality = 0.8,
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Vui lòng chọn tệp ảnh PNG, JPG hoặc WebP.'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Ảnh quá lớn (tối đa 10 MB).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ dataUrl, width: w, height: h });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** Tạo khối nền A4 từ ảnh thiết kế Canva xuất ra (zIndex = 0) để vẽ/đặt chữ tự do lên trên. */
export function createCanvaBackgroundBlock(dataUrl: string): CvCanvasBlock {
  return {
    id: `canva-bg-${Math.random().toString(36).slice(2, 7)}`,
    type: CvCanvasBlockType.SHAPE,
    x: 0,
    y: 0,
    w: A4_WIDTH,
    h: A4_HEIGHT,
    zIndex: 0,
    title: 'Canva Background',
    imageUrl: dataUrl,
    style: { backgroundColor: '#ffffff', borderRadius: 0 },
  };
}
