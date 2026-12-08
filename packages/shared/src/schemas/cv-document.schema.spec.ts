import { CvCanvasBlockType, CvDocumentMode } from '../enums/enums';
import { DEFAULT_LOCALE } from '../enums/locale';
import { createCvDocumentSchema, updateCvDocumentSchema } from './cv-document.schema';

describe('cv-document schemas', () => {
  it('chấp nhận payload tạo CV tối thiểu và điền mặc định hợp lệ', () => {
    const parsed = createCvDocumentSchema.parse({ title: 'CV Thực tập Frontend' });
    expect(parsed.title).toBe('CV Thực tập Frontend');
    expect(parsed.mode).toBe(CvDocumentMode.TEMPLATE);
    expect(parsed.templateKey).toBe('modern-emerald');
    expect(parsed.locale).toBe(DEFAULT_LOCALE);
  });

  it('chấp nhận chế độ CANVAS với danh sách block hợp lệ', () => {
    const parsed = updateCvDocumentSchema.parse({
      mode: CvDocumentMode.CANVAS,
      theme: {
        primaryColor: '#047857',
        fontFamily: 'sans',
        fontSize: 'md',
        lineHeight: 1.5,
      },
      canvasBlocks: [
        {
          id: 'blk-1',
          type: CvCanvasBlockType.HEADING,
          x: 40,
          y: 32,
          w: 420,
          h: 64,
          zIndex: 2,
          text: 'Nguyễn Văn An',
          style: { fontSize: 28, fontWeight: 'bold', textColor: '#0f172a' },
        },
      ],
    });
    expect(parsed.canvasBlocks).toHaveLength(1);
    expect(parsed.canvasBlocks?.[0]?.type).toBe(CvCanvasBlockType.HEADING);
  });

  it('từ chối tiêu đề rỗng và mã màu không hợp lệ', () => {
    expect(createCvDocumentSchema.safeParse({ title: '   ' }).success).toBe(false);
    expect(
      updateCvDocumentSchema.safeParse({
        theme: { primaryColor: 'green', fontFamily: 'sans', fontSize: 'md', lineHeight: 1.4 },
      }).success,
    ).toBe(false);
  });
});
