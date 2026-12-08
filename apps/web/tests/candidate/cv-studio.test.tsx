import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CvDocumentMode, type CvDocument } from '@ltwnc/shared/client';
import { createCvDocumentSchema } from '@ltwnc/shared';
import {
  createCanvaBackgroundBlock,
  parseCanvasTemplateJson,
} from '@/features/cv-studio/canvas-io';
import {
  contentToCanvasBlocks,
  createSampleCvContent,
  CV_TEMPLATES,
} from '@/features/cv-studio/templates';
import { TemplateGalleryClient } from '@/features/cv-studio/components/template-gallery-client';
import { CvBuilderClient } from '@/features/cv-studio/components/cv-builder-client';

const pushMock = vi.fn();
const saveMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
  usePathname: () => '/vi/cv/templates',
}));

vi.mock('@/features/cv-studio/actions', () => ({
  createCvFromTemplateAction: vi.fn(),
  saveCvDocumentAction: (...args: unknown[]) => saveMock(...args),
  publishCvPdfAction: vi.fn(),
  fetchProfileForCvSyncAction: vi.fn(),
}));

vi.mock('@/features/ai/actions', () => ({
  evaluateCvAction: vi.fn(),
  evaluateJobMatchAction: vi.fn(),
  evaluateJobMatchUploadAction: vi.fn(),
}));

const sampleDoc: CvDocument = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'CV Thực tập Frontend',
  mode: CvDocumentMode.TEMPLATE,
  templateKey: 'modern-emerald',
  locale: 'vi',
  theme: {
    primaryColor: '#047857',
    fontFamily: 'sans',
    fontSize: 'md',
    lineHeight: 1.45,
  },
  content: createSampleCvContent('vi'),
  canvasBlocks: [],
  publishedCvFileId: null,
  publishedCvFile: null,
  createdAt: '2026-12-08T00:00:00.000Z',
  updatedAt: '2026-12-08T00:00:00.000Z',
};

describe('CV Studio', () => {
  beforeEach(() => {
    pushMock.mockReset();
    saveMock.mockReset();
  });

  it('chuyển nội dung mẫu sang danh sách khối Canvas hợp lệ và qua được Zod schema', () => {
    const content = createSampleCvContent('vi');
    const blocks = contentToCanvasBlocks(content, sampleDoc.theme, 'vi');
    expect(blocks.length).toBeGreaterThanOrEqual(8);
    expect(blocks.some((b) => b.title === content.personal.fullName)).toBe(true);
    const parsed = createCvDocumentSchema.safeParse({
      title: 'CV Canvas',
      mode: CvDocumentMode.CANVAS,
      templateKey: 'simple-clean',
      locale: 'vi',
      theme: sampleDoc.theme,
      content,
      canvasBlocks: blocks,
    });
    expect(parsed.success).toBe(true);
  });

  it('TemplateGalleryClient lọc theo style và điều hướng khách chưa đăng nhập sang login', async () => {
    const user = userEvent.setup();
    render(<TemplateGalleryClient locale="vi" isCandidate={false} />);

    expect(screen.getAllByRole('article')).toHaveLength(CV_TEMPLATES.length);

    await user.click(screen.getByRole('button', { name: 'Canvas tự do' }));
    expect(screen.getAllByRole('article')).toHaveLength(1);

    await user.click(screen.getAllByRole('button', { name: 'Dùng mẫu này' })[0]!);
    expect(pushMock).toHaveBeenCalledWith(expect.stringContaining('/vi/login?returnTo='));
  });

  it('CvBuilderClient chuyển từ Template sang Canvas và lưu CV qua server action', async () => {
    const user = userEvent.setup();
    saveMock.mockResolvedValue({ ok: true, document: sampleDoc });

    render(<CvBuilderClient locale="vi" initialDoc={sampleDoc} />);

    const titleInput = screen.getByLabelText('Tên CV');
    await user.clear(titleInput);
    await user.type(titleInput, 'CV Fullstack 2026');

    await user.click(screen.getByRole('button', { name: 'Canvas tự do' }));
    expect(screen.getByText('Thêm khối vào Canvas')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Lưu CV' }));
    await waitFor(() => {
      expect(saveMock).toHaveBeenCalledWith(
        'vi',
        sampleDoc.id,
        expect.objectContaining({
          title: 'CV Fullstack 2026',
          mode: CvDocumentMode.CANVAS,
        }),
      );
    });
  });

  it('hỗ trợ phím tắt Ctrl+Z để Undo và Ctrl+Y để Redo trên Canvas', async () => {
    const user = userEvent.setup();
    render(<CvBuilderClient locale="vi" initialDoc={sampleDoc} />);

    // Chuyển sang Canvas (push 1 bước vào history)
    await user.click(screen.getByRole('button', { name: 'Canvas tự do' }));
    expect(screen.getByText('Thêm khối vào Canvas')).toBeInTheDocument();

    // Bấm Ctrl+Z để quay lại chế độ Template
    await user.keyboard('{Control>}z{/Control}');
    expect(screen.getByText('Nội dung CV')).toBeInTheDocument();

    // Bấm Ctrl+Y để Redo lại chế độ Canvas
    await user.keyboard('{Control>}y{/Control}');
    expect(screen.getByText('Thêm khối vào Canvas')).toBeInTheDocument();
  });

  it('tạo khối nền Canva và parse file mẫu Canvas JSON hợp lệ', async () => {
    const bg = createCanvaBackgroundBlock('data:image/jpeg;base64,/9j/4AAQSkZJRg==');
    expect(bg.zIndex).toBe(0);
    expect(bg.w).toBe(794);
    expect(bg.h).toBe(1123);

    const parsedSchema = createCvDocumentSchema.safeParse({
      title: 'CV Canva Import',
      mode: CvDocumentMode.CANVAS,
      templateKey: 'canvas-freeform',
      locale: 'vi',
      theme: sampleDoc.theme,
      content: sampleDoc.content,
      canvasBlocks: [bg],
    });
    expect(parsedSchema.success).toBe(true);

    const jsonText = JSON.stringify({
      version: 1,
      name: 'My Template',
      canvasBlocks: [bg],
    });
    const fakeFile = {
      size: jsonText.length,
      text: async () => jsonText,
    } as unknown as File;
    const imported = await parseCanvasTemplateJson(fakeFile);
    expect(imported.canvasBlocks).toHaveLength(1);
    expect(imported.canvasBlocks[0]?.imageUrl).toBe('data:image/jpeg;base64,/9j/4AAQSkZJRg==');
  });

  it('hỗ trợ tab Lớp (Layers) và phím tắt Ctrl+C / Ctrl+V nhân bản khối trên Canvas', async () => {
    const user = userEvent.setup();
    render(<CvBuilderClient locale="vi" initialDoc={sampleDoc} />);

    await user.click(screen.getByRole('button', { name: 'Canvas tự do' }));
    const initialCount = contentToCanvasBlocks(sampleDoc.content, sampleDoc.theme, 'vi').length;
    expect(screen.getByRole('button', { name: `Lớp (${initialCount})` })).toBeInTheDocument();

    // Chọn 1 khối ở tab Lớp rồi Ctrl+C, Ctrl+V
    await user.click(screen.getByRole('button', { name: `Lớp (${initialCount})` }));
    await user.click(
      screen.getAllByText(sampleDoc.content.personal.fullName, { selector: 'div.truncate' })[0]!,
    );

    await user.keyboard('{Control>}c{/Control}');
    await user.keyboard('{Control>}v{/Control}');

    expect(screen.getByRole('button', { name: `Lớp (${initialCount + 1})` })).toBeInTheDocument();
  });
});
