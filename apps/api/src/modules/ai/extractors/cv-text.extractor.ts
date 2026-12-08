import { inflateSync } from 'node:zlib';
import {
  CvDocumentMode,
  normalizeSearchText,
  type CvCanvasBlock,
  type CvStructuredContent,
} from '@ltwnc/shared';

export interface ExtractedCvSignals {
  rawText: string;
  normalizedText: string;
  wordCount: number;
  hasEmail: boolean;
  hasPhone: boolean;
  hasSummary: boolean;
  hasEducation: boolean;
  hasExperienceOrProjects: boolean;
  hasSkillsSection: boolean;
  quantifiedMetricsCount: number;
  actionVerbsCount: number;
  sectionCount: number;
  explicitSkills: string[];
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(?:\+84|0)[0-9\s.-]{8,13}/;
const METRIC_RE =
  /(?:\b\d+(?:[.,]\d+)?\s*(?:%|trieu|ty|nghin|k\b|m\b|users?|nguoi dung|khach hang|du an|don hang|kpi|roas|roi|gpa|nam|thang|x\b|ms\b|s\b|usd|vnd))/gi;

const ACTION_VERBS = [
  'xay dung',
  'phat trien',
  'toi uu',
  'thiet ke',
  'trien khai',
  'quan ly',
  'phan tich',
  'tang truong',
  'cai thien',
  'lap bao cao',
  'kiem thu',
  'hoach dinh',
  'dieu phoi',
  'tu van',
  'chot don',
  'tuyen dung',
  'dao tao',
  'built',
  'developed',
  'designed',
  'implemented',
  'optimized',
  'managed',
  'analyzed',
  'increased',
  'reduced',
  'led',
  'delivered',
  'automated',
  'launched',
  'achieved',
];

function decodePdfLiteral(str: string): string {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

function extractTextOps(content: string): string[] {
  const parts: string[] = [];
  const tjRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
  let m: RegExpExecArray | null;
  while ((m = tjRe.exec(content)) !== null) {
    if (m[1]) parts.push(decodePdfLiteral(m[1]));
  }
  const tjArrRe = /\[(.*?)\]\s*TJ/gs;
  while ((m = tjArrRe.exec(content)) !== null) {
    const inner = m[1] ?? '';
    const strRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
    let sm: RegExpExecArray | null;
    const chunk: string[] = [];
    while ((sm = strRe.exec(inner)) !== null) {
      if (sm[1]) chunk.push(decodePdfLiteral(sm[1]));
    }
    if (chunk.length) parts.push(chunk.join(''));
  }
  return parts;
}

/**
 * Lightweight zero-dependency PDF text extractor:
 * decompresses FlateDecode streams and extracts PDF Tj/TJ text operators.
 */
export function extractTextFromPdfBuffer(buffer: Buffer): string {
  const chunks: string[] = [];
  const latin = buffer.toString('latin1');

  // 1. Direct uncompressed operators
  chunks.push(...extractTextOps(latin));

  // 2. Decompress FlateDecode streams
  const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRe.exec(latin)) !== null) {
    const streamRaw = match[1];
    if (!streamRaw || streamRaw.length > 2_000_000) continue;
    try {
      const inflated = inflateSync(Buffer.from(streamRaw, 'latin1')).toString('utf8');
      chunks.push(...extractTextOps(inflated));
    } catch {
      // Non-Flate or image stream; safely skip
    }
  }

  const joined = chunks.join(' ').replace(/\s+/g, ' ').trim();

  if (joined.length >= 20) return joined;

  // Fallback: extract printable ASCII/UTF-8 runs for simple PDFs
  const fallback = buffer
    .toString('utf8')
    .replace(/[^\p{L}\p{N}\s@.,:+%/-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return fallback.slice(0, 12000);
}

export function extractSignalsFromRawText(
  rawText: string,
  explicitSkills: string[] = [],
): ExtractedCvSignals {
  const clean = rawText.replace(/\s+/g, ' ').trim();
  const normalized = normalizeSearchText(clean);
  const wordCount = clean ? clean.split(/\s+/).length : 0;

  const hasEmail = EMAIL_RE.test(clean);
  const hasPhone = PHONE_RE.test(clean);
  const hasSummary = /\b(muc tieu|gioi thieu|tom tat|summary|objective|about me|profile)\b/.test(
    normalized,
  );
  const hasEducation =
    /\b(hoc van|dai hoc|cao dang|chuyen nganh|gpa|education|university|college|bachelor|degree)\b/.test(
      normalized,
    );
  const hasExperienceOrProjects =
    /\b(kinh nghiem|du an|thuc tap|cong ty|experience|project|intern|work history|achievements)\b/.test(
      normalized,
    );
  const hasSkillsSection =
    explicitSkills.length > 0 ||
    /\b(ky nang|skills|cong nghe|tech stack|tools|ngon ngu|chuyen mon)\b/.test(normalized);

  const metricsMatches = normalized.match(METRIC_RE) ?? [];
  const actionVerbsCount = ACTION_VERBS.filter((verb) => normalized.includes(verb)).length;

  const sectionCount = [
    hasSummary,
    hasEducation,
    hasExperienceOrProjects,
    hasSkillsSection,
    hasEmail || hasPhone,
  ].filter(Boolean).length;

  return {
    rawText: clean.slice(0, 16000),
    normalizedText: normalized.slice(0, 16000),
    wordCount,
    hasEmail,
    hasPhone,
    hasSummary,
    hasEducation,
    hasExperienceOrProjects,
    hasSkillsSection,
    quantifiedMetricsCount: metricsMatches.length,
    actionVerbsCount,
    sectionCount,
    explicitSkills,
  };
}

export function extractSignalsFromCvDocument(doc: {
  mode: CvDocumentMode;
  title: string;
  content: CvStructuredContent;
  canvasBlocks: CvCanvasBlock[];
}): ExtractedCvSignals {
  if (doc.mode === CvDocumentMode.CANVAS && doc.canvasBlocks?.length) {
    const lines: string[] = [doc.title];
    const explicitSkills: string[] = [];
    for (const block of doc.canvasBlocks) {
      if (block.title) lines.push(block.title);
      if (block.text) lines.push(block.text);
      if (block.items?.length) {
        lines.push(...block.items);
        if (block.type === 'SKILLS') {
          explicitSkills.push(...block.items.map((x) => x.replace(/\s*\(\d\/5\)\s*$/, '').trim()));
        }
      }
    }
    return extractSignalsFromRawText(lines.join('\n'), explicitSkills.filter(Boolean));
  }

  const c = doc.content;
  const lines: string[] = [
    doc.title,
    c.personal.fullName,
    c.personal.roleTitle,
    c.personal.email,
    c.personal.phone,
    c.personal.location,
    c.personal.website,
    c.personal.summary ? `Mục tiêu nghề nghiệp: ${c.personal.summary}` : '',
    ...c.education.map(
      (e) =>
        `Học vấn: ${e.school} - ${e.major} (${e.period}) ${e.gpa ? `GPA ${e.gpa}` : ''} ${e.details}`,
    ),
    ...c.experience.map(
      (e) => `Kinh nghiệm: ${e.position} tại ${e.company} (${e.period}) ${e.description}`,
    ),
    ...c.projects.map(
      (p) => `Dự án: ${p.name} - ${p.role} (${p.period}) [${p.techStack}] ${p.description}`,
    ),
    c.skills.length ? `Kỹ năng: ${c.skills.map((s) => s.name).join(', ')}` : '',
    ...c.activities.map((a) => `Hoạt động: ${a.title} ${a.subtitle} ${a.description}`),
    ...c.certificates.map(
      (cert) => `Chứng chỉ: ${cert.title} ${cert.subtitle} ${cert.description}`,
    ),
  ].filter(Boolean);

  const explicitSkills = c.skills.map((s) => s.name.trim()).filter(Boolean);
  const signals = extractSignalsFromRawText(lines.join('\n'), explicitSkills);

  return {
    ...signals,
    hasSummary: signals.hasSummary || Boolean(c.personal.summary?.trim()),
    hasEducation: signals.hasEducation || c.education.length > 0,
    hasExperienceOrProjects:
      signals.hasExperienceOrProjects || c.experience.length > 0 || c.projects.length > 0,
    hasSkillsSection: signals.hasSkillsSection || c.skills.length > 0,
  };
}
