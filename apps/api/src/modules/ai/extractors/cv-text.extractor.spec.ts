import { deflateSync } from 'node:zlib';
import {
  CvCanvasBlockType,
  CvDocumentMode,
  cvCanvasBlockSchema,
  cvStructuredContentSchema,
} from '@ltwnc/shared';
import {
  extractSignalsFromCvDocument,
  extractSignalsFromRawText,
  extractTextFromPdfBuffer,
} from './cv-text.extractor';

/** PDF tối giản: một đoạn chữ thường (Tj) và một stream nén FlateDecode (TJ). */
function makePdf(plainOps: string, compressedOps: string): Buffer {
  const header = Buffer.from(`%PDF-1.4\n1 0 obj\n<<>>\nstream\n${plainOps}\nendstream\nendobj\n`);
  const compressed = deflateSync(Buffer.from(compressedOps, 'latin1'));
  return Buffer.concat([
    header,
    Buffer.from('2 0 obj\n<< /Filter /FlateDecode >>\nstream\n'),
    compressed,
    Buffer.from('\nendstream\nendobj\n%%EOF'),
  ]);
}

describe('extractTextFromPdfBuffer', () => {
  it('đọc chữ ở cả toán tử Tj thường và TJ trong stream nén, giải mã ký tự thoát', () => {
    const pdf = makePdf(
      'BT (Nguyen Van A \\(Backend\\)) Tj ET',
      'BT [(Kinh ) -20 (nghiem NestJS) 10 (, PostgreSQL)] TJ ET',
    );
    const text = extractTextFromPdfBuffer(pdf);
    expect(text).toContain('Nguyen Van A (Backend)');
    expect(text).toContain('Kinh nghiem NestJS, PostgreSQL');
  });

  it('bỏ qua stream không giải nén được (ảnh) mà không lỗi', () => {
    const pdf = Buffer.from(
      '%PDF-1.4\nstream\nÿØÿà du lieu anh\nendstream\n' +
        'BT (Thuc tap sinh frontend React TypeScript) Tj ET',
      'latin1',
    );
    expect(extractTextFromPdfBuffer(pdf)).toBe('Thuc tap sinh frontend React TypeScript');
  });

  it('PDF không có toán tử chữ thì lấy các đoạn chữ in được làm dự phòng', () => {
    const text = extractTextFromPdfBuffer(
      Buffer.from('%PDF \x00\x01 Email: a@b.vn ### Go', 'utf8'),
    );
    expect(text).toBe('%PDF Email: a@b.vn Go');
  });
});

describe('extractSignalsFromRawText', () => {
  it('nhận ra liên hệ, các mục CV, số liệu định lượng và động từ hành động', () => {
    const signals = extractSignalsFromRawText(
      `Mục tiêu nghề nghiệp: trở thành backend developer.
       Học vấn: Đại học Bách khoa, GPA 3.6.
       Kinh nghiệm: thực tập tại công ty ABC, xây dựng API giúp giảm 40% thời gian phản hồi,
       tối ưu truy vấn phục vụ 2000 người dùng.
       Kỹ năng: NestJS, PostgreSQL.
       Email: an.nguyen@example.com - SĐT 0912 345 678`,
    );
    expect(signals).toMatchObject({
      hasEmail: true,
      hasPhone: true,
      hasSummary: true,
      hasEducation: true,
      hasExperienceOrProjects: true,
      hasSkillsSection: true,
      sectionCount: 5,
    });
    expect(signals.quantifiedMetricsCount).toBeGreaterThanOrEqual(2);
    expect(signals.actionVerbsCount).toBeGreaterThanOrEqual(2);
    expect(signals.normalizedText).toContain('kinh nghiem');
  });

  it('văn bản rỗng hoặc sơ sài thì không có tín hiệu nào', () => {
    expect(extractSignalsFromRawText('   ')).toMatchObject({
      wordCount: 0,
      hasEmail: false,
      hasPhone: false,
      sectionCount: 0,
      quantifiedMetricsCount: 0,
      actionVerbsCount: 0,
      explicitSkills: [],
    });
  });

  it('có danh sách kỹ năng rõ ràng thì tính là có mục kỹ năng; cắt văn bản quá dài', () => {
    const long = 'lorem '.repeat(5000);
    const signals = extractSignalsFromRawText(long, ['React']);
    expect(signals.hasSkillsSection).toBe(true);
    expect(signals.explicitSkills).toEqual(['React']);
    expect(signals.rawText.length).toBe(16000);
    expect(signals.wordCount).toBe(5000);
  });
});

describe('extractSignalsFromCvDocument', () => {
  const block = (data: Record<string, unknown>) =>
    cvCanvasBlockSchema.parse({ x: 0, y: 0, w: 200, h: 40, zIndex: 0, ...data });

  it('CV dạng canvas: gom chữ các khối, lấy kỹ năng từ khối SKILLS và bỏ mức (x/5)', () => {
    const signals = extractSignalsFromCvDocument({
      mode: CvDocumentMode.CANVAS,
      title: 'CV Backend',
      content: cvStructuredContentSchema.parse({ personal: {} }),
      canvasBlocks: [
        block({ id: 'b1', type: CvCanvasBlockType.TEXT, title: 'Giới thiệu', text: 'Summary' }),
        block({
          id: 'b2',
          type: CvCanvasBlockType.SKILLS,
          items: ['NestJS (4/5)', 'Docker', ' (3/5)'],
        }),
        block({ id: 'b3', type: CvCanvasBlockType.TEXT, items: ['Dự án InternPath'] }),
      ],
    });
    expect(signals.explicitSkills).toEqual(['NestJS', 'Docker']);
    expect(signals.rawText).toContain('CV Backend');
    expect(signals.rawText).toContain('Dự án InternPath');
    expect(signals.hasSummary).toBe(true);
    expect(signals.hasSkillsSection).toBe(true);
  });

  it('CV dạng mẫu: dựng văn bản từ từng mục và đánh dấu mục theo dữ liệu đã nhập', () => {
    const content = cvStructuredContentSchema.parse({
      personal: {
        fullName: 'Nguyễn Văn An',
        email: 'an@example.com',
        phone: '0912345678',
        summary: 'Yêu thích backend',
      },
      education: [{ id: 'e1', school: 'ĐH Bách khoa', major: 'CNTT', gpa: '3.6' }],
      experience: [{ id: 'x1', company: 'ABC', position: 'Intern', description: 'Built API' }],
      projects: [{ id: 'p1', name: 'InternPath', techStack: 'NestJS' }],
      skills: [
        { id: 's1', name: ' TypeScript ' },
        { id: 's2', name: 'SQL' },
      ],
      activities: [{ id: 'a1', title: 'CLB Tin học' }],
      certificates: [{ id: 'c1', title: 'TOEIC 800' }],
    });
    const signals = extractSignalsFromCvDocument({
      mode: CvDocumentMode.TEMPLATE,
      title: 'CV chính',
      content,
      canvasBlocks: [],
    });
    expect(signals).toMatchObject({
      hasEmail: true,
      hasPhone: true,
      hasSummary: true,
      hasEducation: true,
      hasExperienceOrProjects: true,
      hasSkillsSection: true,
      explicitSkills: ['TypeScript', 'SQL'],
    });
    expect(signals.rawText).toContain('GPA 3.6');
    expect(signals.rawText).toContain('Chứng chỉ: TOEIC 800');
  });

  it('CV mẫu còn trống chỉ có tiêu đề, không bật mục nào', () => {
    const signals = extractSignalsFromCvDocument({
      mode: CvDocumentMode.CANVAS,
      title: 'CV trống',
      content: cvStructuredContentSchema.parse({ personal: {} }),
      canvasBlocks: [],
    });
    expect(signals).toMatchObject({
      rawText: 'CV trống',
      hasSummary: false,
      hasEducation: false,
      hasExperienceOrProjects: false,
      hasSkillsSection: false,
    });
  });
});
