import {
  normalizeSearchText,
  type AiAtsCheckItem,
  type CvReviewResult,
  type CvReviewSuggestion,
  type CvReviewVerdict,
  type JobMatchEvaluationResult,
  type JobMatchVerdict,
  type Locale,
  type SuggestedPositionFit,
} from '@ltwnc/shared';
import type { ExtractedCvSignals } from '../extractors/cv-text.extractor';

export interface CatalogPositionRef {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
}

export interface CatalogSkillRef {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
}

export interface JobMatchContext {
  jobId: string;
  jobTitle: string;
  description: string;
  requirements: string;
  requiredSkills: string[];
  preferredSkills: string[];
  positionSlug?: string | null;
  positionName?: string | null;
  /** Tên khác của từng kỹ năng (vi, en, slug), khoá theo tên hiển thị trong requiredSkills/preferredSkills. */
  skillAliases?: Record<string, string[]>;
  /** Kỹ năng (tên hiển thị) ứng viên đã khai trong hồ sơ. */
  profileSkills?: string[];
}

/**
 * Multi-industry bilingual keyword taxonomy mapped to canonical position slugs.
 * Supports IT, Data, QA, DevOps, Design, BA, Marketing, Accounting/Finance, HR, Sales.
 */
const POSITION_KEYWORDS: Record<string, string[]> = {
  'frontend-developer': [
    'frontend',
    'front-end',
    'react',
    'reactjs',
    'next.js',
    'nextjs',
    'vue',
    'angular',
    'typescript',
    'javascript',
    'html',
    'css',
    'tailwind',
    'redux',
    'responsive',
    'giao dien',
  ],
  'backend-developer': [
    'backend',
    'back-end',
    'nestjs',
    'node.js',
    'nodejs',
    'express',
    'spring boot',
    'java',
    'django',
    'fastapi',
    'golang',
    '.net',
    'postgresql',
    'mysql',
    'mongodb',
    'redis',
    'rest api',
    'graphql',
    'microservices',
  ],
  'fullstack-developer': [
    'fullstack',
    'full-stack',
    'react',
    'nextjs',
    'nodejs',
    'nestjs',
    'typescript',
    'postgresql',
    'mongodb',
    'rest api',
    'docker',
    'frontend',
    'backend',
  ],
  'mobile-developer': [
    'mobile',
    'flutter',
    'dart',
    'react native',
    'android',
    'kotlin',
    'ios',
    'swift',
    'firebase',
    'app store',
    'play store',
  ],
  'data-analyst': [
    'data analyst',
    'phan tich du lieu',
    'sql',
    'python',
    'pandas',
    'power bi',
    'tableau',
    'excel',
    'dashboard',
    'etl',
    'bigquery',
    'statistics',
    'thong ke',
    'bao cao du lieu',
  ],
  'ai-ml-engineer': [
    'machine learning',
    'deep learning',
    'ai',
    'nlp',
    'computer vision',
    'pytorch',
    'tensorflow',
    'scikit-learn',
    'llm',
    'rag',
    'python',
    'tri tue nhan tao',
  ],
  'qa-tester': [
    'qa',
    'qc',
    'tester',
    'kiem thu',
    'test case',
    'manual test',
    'automation test',
    'selenium',
    'playwright',
    'cypress',
    'postman',
    'jira',
    'bug',
  ],
  'devops-engineer': [
    'devops',
    'docker',
    'kubernetes',
    'k8s',
    'ci/cd',
    'github actions',
    'jenkins',
    'aws',
    'gcp',
    'azure',
    'terraform',
    'linux',
    'nginx',
    'prometheus',
  ],
  'ui-ux-designer': [
    'ui/ux',
    'ui ux',
    'figma',
    'wireframe',
    'prototype',
    'design system',
    'user research',
    'usability',
    'adobe xd',
    'photoshop',
    'illustrator',
    'thiet ke giao dien',
  ],
  'business-analyst': [
    'business analyst',
    'phan tich nghiep vu',
    'brd',
    'srs',
    'use case',
    'bpmn',
    'uml',
    'user story',
    'backlog',
    'agile',
    'scrum',
    'stakeholder',
    'wireframe',
  ],
  'digital-marketing': [
    'marketing',
    'digital marketing',
    'seo',
    'sem',
    'facebook ads',
    'google ads',
    'tiktok ads',
    'content',
    'social media',
    'roas',
    'ctr',
    'conversion',
    'google analytics',
    'truyen thong',
    'thuong hieu',
  ],
  'accounting-finance': [
    'ke toan',
    'tai chinh',
    'accounting',
    'finance',
    'thue',
    'gtgt',
    'tndn',
    'bao cao tai chinh',
    'misa',
    'fast',
    'cong no',
    'hoa don',
    'hach toan',
    'kiem toan',
    'excel',
    'ngan sach',
  ],
  'human-resources': [
    'nhan su',
    'hr',
    'human resources',
    'tuyen dung',
    'recruitment',
    'c&b',
    'cham cong',
    'tinh luong',
    'bhxh',
    'onboarding',
    'dao tao',
    'hanh chinh',
    'luat lao dong',
  ],
  'sales-business-dev': [
    'kinh doanh',
    'sales',
    'business development',
    'b2b',
    'b2c',
    'cham soc khach hang',
    'crm',
    'doanh so',
    'chot don',
    'telesales',
    'dam phan',
    'phat trien thi truong',
    'kpi doanh thu',
  ],
};

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function verdictFromCvScore(score: number): CvReviewVerdict {
  if (score >= 82) return 'EXCELLENT';
  if (score >= 66) return 'GOOD';
  if (score >= 48) return 'FAIR';
  return 'NEEDS_IMPROVEMENT';
}

export function verdictFromJobScore(score: number): JobMatchVerdict {
  if (score >= 78) return 'STRONG_FIT';
  if (score >= 60) return 'GOOD_FIT';
  if (score >= 40) return 'PARTIAL_FIT';
  return 'LOW_FIT';
}

/** Bỏ phần chú thích trong ngoặc: "Playwright (kiểm thử tự động)" -> "Playwright". */
function stripParenthetical(name: string): string {
  return name.replace(/\s*[([][^)\]]*[)\]]\s*/g, ' ').trim();
}

function skillVariants(name: string, aliases: readonly string[] = []): string[] {
  return Array.from(
    new Set([name, ...aliases].flatMap((n) => [n, stripParenthetical(n)]).filter(Boolean)),
  );
}

function cvMentionsSkill(
  normalizedText: string,
  name: string,
  aliases?: readonly string[],
): boolean {
  return skillVariants(name, aliases).some((v) => containsToken(normalizedText, v));
}

function containsToken(normalizedText: string, rawToken: string): boolean {
  const token = normalizeSearchText(rawToken);
  if (!token || token.length < 2) return false;
  if (token.length <= 3) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(normalizedText);
  }
  return normalizedText.includes(token);
}

export function buildAtsChecks(signals: ExtractedCvSignals, locale: Locale): AiAtsCheckItem[] {
  const vi = locale === 'vi';
  return [
    {
      key: 'contact',
      label: vi ? 'Thông tin liên hệ (Email & SĐT)' : 'Contact details (Email & Phone)',
      passed: signals.hasEmail && signals.hasPhone,
      detail:
        signals.hasEmail && signals.hasPhone
          ? vi
            ? 'Đã có đầy đủ email và số điện thoại.'
            : 'Both email and phone number detected.'
          : vi
            ? 'Thiếu email hoặc số điện thoại để nhà tuyển dụng liên hệ.'
            : 'Missing email or phone number.',
    },
    {
      key: 'education',
      label: vi ? 'Học vấn / Chuyên ngành' : 'Education / Major',
      passed: signals.hasEducation,
      detail: signals.hasEducation
        ? vi
          ? 'Có thông tin học vấn rõ ràng.'
          : 'Education section detected.'
        : vi
          ? 'Nên bổ sung trường học, chuyên ngành và thời gian học.'
          : 'Add your university, major, and graduation period.',
    },
    {
      key: 'experience_projects',
      label: vi ? 'Kinh nghiệm hoặc Dự án thực tế' : 'Experience or Projects',
      passed: signals.hasExperienceOrProjects,
      detail: signals.hasExperienceOrProjects
        ? vi
          ? 'Đã trình bày kinh nghiệm làm việc hoặc dự án.'
          : 'Experience or project work found.'
        : vi
          ? 'Thiếu phần Kinh nghiệm / Dự án — mục quan trọng nhất với thực tập sinh.'
          : 'Add practical projects or internship experience.',
    },
    {
      key: 'skills',
      label: vi ? 'Danh mục kỹ năng chuyên môn' : 'Dedicated Skills section',
      passed: signals.hasSkillsSection,
      detail: signals.hasSkillsSection
        ? vi
          ? 'Có liệt kê kỹ năng giúp ATS dễ lọc từ khóa.'
          : 'Skills section present for ATS keyword matching.'
        : vi
          ? 'Nên thêm mục Kỹ năng rõ ràng theo nhóm công cụ/chuyên môn.'
          : 'Add a clear Skills section.',
    },
    {
      key: 'metrics',
      label: vi
        ? 'Số liệu định lượng thành tích (KPI, %, doanh số...)'
        : 'Quantified impact metrics',
      passed: signals.quantifiedMetricsCount >= 2,
      detail:
        signals.quantifiedMetricsCount >= 2
          ? vi
            ? `Phát hiện ${signals.quantifiedMetricsCount} chỉ số định lượng trong CV.`
            : `Found ${signals.quantifiedMetricsCount} quantified metrics.`
          : vi
            ? 'Ít số liệu cụ thể. Hãy thêm con số (VD: giảm 30% thời gian, phục vụ 500 user, GPA 3.5/4).'
            : 'Add measurable numbers (e.g., improved speed by 30%, 500 users, KPIs).',
    },
    {
      key: 'length',
      label: vi ? 'Độ dài chuẩn ATS (120–900 từ)' : 'Optimal ATS length (120–900 words)',
      passed: signals.wordCount >= 120 && signals.wordCount <= 950,
      detail:
        signals.wordCount < 120
          ? vi
            ? `CV hiện khá ngắn (${signals.wordCount} từ), nên bổ sung mô tả chi tiết hơn.`
            : `CV is quite brief (${signals.wordCount} words); add more detail.`
          : signals.wordCount > 950
            ? vi
              ? `CV khá dài (${signals.wordCount} từ), nên cô đọng trong 1–2 trang.`
              : `CV is long (${signals.wordCount} words); keep it concise.`
            : vi
              ? `Độ dài hợp lý (${signals.wordCount} từ).`
              : `Good length (${signals.wordCount} words).`,
    },
  ];
}

export function detectCatalogSkills(
  signals: ExtractedCvSignals,
  catalogSkills: CatalogSkillRef[],
  locale: Locale,
): string[] {
  const found = new Set<string>(signals.explicitSkills.slice(0, 12));
  for (const s of catalogSkills) {
    if (cvMentionsSkill(signals.normalizedText, s.nameVi, [s.nameEn, s.slug.replace(/-/g, ' ')])) {
      found.add(locale === 'vi' ? s.nameVi : s.nameEn);
    }
  }
  return Array.from(found).slice(0, 15);
}

export function rankPositionsDeterministic(
  signals: ExtractedCvSignals,
  positions: CatalogPositionRef[],
  locale: Locale,
): SuggestedPositionFit[] {
  const vi = locale === 'vi';
  const scored: SuggestedPositionFit[] = [];

  for (const pos of positions) {
    const baseKeywords = POSITION_KEYWORDS[pos.slug] ?? [];
    const dynamicKeywords = [
      pos.nameVi,
      pos.nameEn,
      pos.slug.replace(/-/g, ' '),
      ...pos.nameEn
        .replace(/\b(developer|engineer|intern|specialist)\b/gi, '')
        .split(/[/,&()-]+/)
        .map((x) => x.trim())
        .filter((x) => x.length >= 2),
    ];
    const allKeywords = Array.from(new Set([...baseKeywords, ...dynamicKeywords]));
    const matched = allKeywords.filter((kw) => containsToken(signals.normalizedText, kw));

    if (matched.length === 0) continue;

    // Bonus if the position name itself appears in the CV
    const directTitleMatch =
      containsToken(signals.normalizedText, pos.nameVi) ||
      containsToken(signals.normalizedText, pos.nameEn) ||
      containsToken(
        signals.normalizedText,
        pos.nameEn.replace(/\b(developer|engineer)\b/gi, '').trim(),
      );

    const ratio = Math.min(
      1,
      matched.length / Math.min(6, Math.max(3, baseKeywords.length * 0.45)),
    );
    const fitScore = clampScore(
      ratio * 78 + (directTitleMatch ? 18 : 0) + Math.min(4, matched.length),
    );
    const displayName = vi ? pos.nameVi : pos.nameEn;

    scored.push({
      positionId: pos.id,
      positionName: displayName,
      positionSlug: pos.slug,
      fitScore,
      reason: vi
        ? `Khớp ${matched.length} từ khóa chuyên môn: ${matched.slice(0, 4).join(', ')}.`
        : `Matches ${matched.length} domain keywords: ${matched.slice(0, 4).join(', ')}.`,
    });
  }

  return scored.sort((a, b) => b.fitScore - a.fitScore).slice(0, 4);
}

export function evaluateCvDeterministic(
  signals: ExtractedCvSignals,
  positions: CatalogPositionRef[],
  skills: CatalogSkillRef[],
  locale: Locale,
): CvReviewResult {
  const vi = locale === 'vi';
  const atsChecks = buildAtsChecks(signals, locale);
  const passedChecks = atsChecks.filter((c) => c.passed).length;

  const atsScore = clampScore((passedChecks / atsChecks.length) * 100);
  const detectedSkills = detectCatalogSkills(signals, skills, locale);
  const skillsScore = clampScore(
    Math.min(100, detectedSkills.length * 14 + (signals.hasSkillsSection ? 22 : 0)),
  );
  const contentScore = clampScore(
    (signals.hasExperienceOrProjects ? 35 : 8) +
      (signals.hasEducation ? 18 : 0) +
      (signals.hasSummary ? 12 : 0) +
      Math.min(20, signals.quantifiedMetricsCount * 7) +
      Math.min(15, signals.actionVerbsCount * 4),
  );
  const readabilityScore = clampScore(
    (signals.wordCount >= 120 && signals.wordCount <= 900
      ? 55
      : signals.wordCount >= 60
        ? 35
        : 15) +
      signals.sectionCount * 9,
  );
  const overallScore = clampScore(
    atsScore * 0.3 + contentScore * 0.35 + skillsScore * 0.2 + readabilityScore * 0.15,
  );

  const suggestedPositions = rankPositionsDeterministic(signals, positions, locale);

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const suggestions: CvReviewSuggestion[] = [];

  if (signals.hasEmail && signals.hasPhone) {
    strengths.push(
      vi
        ? 'Thông tin liên hệ đầy đủ, rõ ràng để nhà tuyển dụng phản hồi nhanh.'
        : 'Complete contact details for quick recruiter follow-up.',
    );
  } else {
    weaknesses.push(
      vi
        ? 'Thiếu thông tin liên hệ (email hoặc số điện thoại).'
        : 'Missing contact details (email or phone).',
    );
    suggestions.push({
      section: vi ? 'Thông tin cá nhân' : 'Contact',
      issue: vi ? 'Chưa đủ email và số điện thoại.' : 'Incomplete contact info.',
      recommendation: vi
        ? 'Thêm email chuyên nghiệp và số điện thoại ở đầu trang CV.'
        : 'Include a professional email and active phone number at the top.',
      priority: 'HIGH',
    });
  }

  if (signals.hasExperienceOrProjects) {
    strengths.push(
      vi
        ? 'Có phần kinh nghiệm / dự án thực tế giúp chứng minh năng lực.'
        : 'Includes practical experience or projects.',
    );
  } else {
    weaknesses.push(
      vi
        ? 'Chưa có mục Kinh nghiệm làm việc hoặc Dự án cá nhân/đồ án.'
        : 'No work experience or project section detected.',
    );
    suggestions.push({
      section: vi ? 'Dự án / Kinh nghiệm' : 'Projects / Experience',
      issue: vi ? 'Thiếu minh chứng thực hành.' : 'Missing practical evidence.',
      recommendation: vi
        ? 'Bổ sung 2–3 đồ án môn học hoặc dự án cá nhân kèm vai trò, công cụ và kết quả đạt được.'
        : 'Add 2–3 academic or personal projects with your role, tools, and outcomes.',
      priority: 'HIGH',
    });
  }

  if (signals.quantifiedMetricsCount >= 2) {
    strengths.push(
      vi
        ? `Biết dùng số liệu cụ thể (${signals.quantifiedMetricsCount} chỉ số) để tăng độ thuyết phục.`
        : `Uses quantified metrics (${signals.quantifiedMetricsCount} indicators) to prove impact.`,
    );
  } else {
    weaknesses.push(
      vi
        ? 'Nội dung còn mang tính mô tả chung, thiếu số liệu định lượng kết quả.'
        : 'Descriptions lack measurable numbers and outcomes.',
    );
    suggestions.push({
      section: vi ? 'Mô tả thành tích' : 'Impact & Metrics',
      issue: vi ? 'Ít con số chứng minh kết quả.' : 'Few quantified outcomes.',
      recommendation: vi
        ? 'Áp dụng công thức STAR/XYZ: thêm con số cụ thể (VD: tăng 25% tương tác, xử lý 1.000 bản ghi/ngày, giảm 30% lỗi).'
        : 'Quantify achievements with numbers (e.g., +25% engagement, 30% faster response).',
      priority: 'MEDIUM',
    });
  }

  if (detectedSkills.length >= 4) {
    strengths.push(
      vi
        ? `Liệt kê rõ các kỹ năng nổi bật (${detectedSkills.slice(0, 5).join(', ')}).`
        : `Clearly highlights key skills (${detectedSkills.slice(0, 5).join(', ')}).`,
    );
  } else {
    weaknesses.push(
      vi
        ? 'Danh sách kỹ năng chuyên môn còn mỏng so với chuẩn lọc ATS.'
        : 'Skills list is too sparse for ATS keyword matching.',
    );
    suggestions.push({
      section: vi ? 'Kỹ năng' : 'Skills',
      issue: vi ? 'Ít từ khóa kỹ năng chuyên môn.' : 'Too few domain skill keywords.',
      recommendation: vi
        ? 'Bổ sung các công cụ, kỹ năng cứng và kỹ năng mềm liên quan trực tiếp đến vị trí mục tiêu.'
        : 'Add specific tools, technical/domain skills aligned with your target role.',
      priority: 'MEDIUM',
    });
  }

  if (signals.wordCount < 120) {
    weaknesses.push(
      vi
        ? `Nội dung CV hiện quá ngắn (${signals.wordCount} từ), chưa đủ thuyết phục nhà tuyển dụng.`
        : `CV content is too short (${signals.wordCount} words).`,
    );
    suggestions.push({
      section: vi ? 'Tổng thể nội dung' : 'Overall Content',
      issue: vi ? 'Thiếu chiều sâu thông tin.' : 'Insufficient detail.',
      recommendation: vi
        ? 'Mở rộng mô tả vai trò, công việc đã làm và kết quả cụ thể để đạt tối thiểu 200–450 từ.'
        : 'Expand role descriptions and project outcomes to at least 200–450 words.',
      priority: 'HIGH',
    });
  }

  const verdict = verdictFromCvScore(overallScore);
  const topPos = suggestedPositions[0];
  const summary = vi
    ? `CV đạt ${overallScore}/100 điểm chuẩn ATS.${topPos ? ` Hồ sơ thể hiện rõ nhất ở vị trí "${topPos.positionName}" (${topPos.fitScore}%).` : ''} ${weaknesses.length ? `Cần ưu tiên khắc phục: ${weaknesses[0]}` : 'Bố cục và nội dung nhìn chung rất tốt, sẵn sàng ứng tuyển.'}`
    : `Your CV scores ${overallScore}/100 on ATS readiness.${topPos ? ` Strongest alignment is "${topPos.positionName}" (${topPos.fitScore}%).` : ''} ${weaknesses.length ? `Top area to improve: ${weaknesses[0]}` : 'Well-structured and ready for applications.'}`;

  return {
    overallScore,
    atsScore,
    contentScore,
    skillsScore,
    readabilityScore,
    verdict,
    mode: 'heuristic',
    model: 'deterministic-ats-v1',
    summary,
    strengths: strengths.length
      ? strengths
      : [vi ? 'Đã có nền tảng cơ bản để phát triển thêm.' : 'Basic structure is in place.'],
    weaknesses,
    suggestions,
    suggestedPositions,
    detectedSkills,
    atsChecks,
    analyzedAt: new Date().toISOString(),
  };
}

export function evaluateJobMatchDeterministic(
  signals: ExtractedCvSignals,
  job: JobMatchContext,
  locale: Locale,
): JobMatchEvaluationResult {
  const vi = locale === 'vi';
  const atsChecks = buildAtsChecks(signals, locale);

  const inCv = (sk: string) => cvMentionsSkill(signals.normalizedText, sk, job.skillAliases?.[sk]);
  const profileOwned = new Set(job.profileSkills ?? []);
  const has = (sk: string) => inCv(sk) || profileOwned.has(sk);
  const matchedRequired = job.requiredSkills.filter(has);
  const missingRequired = job.requiredSkills.filter((sk) => !has(sk));
  const matchedPreferred = job.preferredSkills.filter(has);
  const missingPreferred = job.preferredSkills.filter((sk) => !has(sk));
  // Có trong hồ sơ nhưng CV chưa ghi: vẫn tính là có, nhưng nhắc đưa vào CV.
  const onlyInProfile = [...job.requiredSkills, ...job.preferredSkills].filter(
    (sk) => profileOwned.has(sk) && !inCv(sk),
  );

  // Required skills score (0..100)
  const requiredRatio = job.requiredSkills.length
    ? matchedRequired.length / job.requiredSkills.length
    : null;
  const preferredRatio = job.preferredSkills.length
    ? matchedPreferred.length / job.preferredSkills.length
    : null;

  // Domain / JD keyword overlap (multi-industry, works even when JD has few tagged skills)
  const jdNormalized = normalizeSearchText(
    `${job.jobTitle} ${job.description} ${job.requirements}`,
  );
  const positionKws = job.positionSlug ? (POSITION_KEYWORDS[job.positionSlug] ?? []) : [];
  const jdTokens = Array.from(
    new Set([
      ...positionKws.filter((kw) => containsToken(jdNormalized, kw)),
      ...jdNormalized
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !STOPWORDS.has(w))
        .slice(0, 40),
    ]),
  );
  const jdMatched = jdTokens.filter((tok) => containsToken(signals.normalizedText, tok));
  const jdOverlapRatio = jdTokens.length
    ? Math.min(1, jdMatched.length / Math.min(12, Math.max(4, jdTokens.length * 0.45)))
    : 0.4;

  const atsRatio = atsChecks.filter((c) => c.passed).length / atsChecks.length;

  let ruleScore: number;
  if (requiredRatio !== null && preferredRatio !== null) {
    ruleScore = clampScore(
      requiredRatio * 55 + preferredRatio * 15 + jdOverlapRatio * 20 + atsRatio * 10,
    );
  } else if (requiredRatio !== null) {
    ruleScore = clampScore(requiredRatio * 65 + jdOverlapRatio * 25 + atsRatio * 10);
  } else {
    ruleScore = clampScore(jdOverlapRatio * 80 + atsRatio * 20);
  }

  // Penalize very empty CVs so they never get inflated scores
  if (signals.wordCount < 45) {
    ruleScore = Math.min(ruleScore, 30);
  }

  const matchedSkills = Array.from(new Set([...matchedRequired, ...matchedPreferred]));
  const missingSkills = Array.from(new Set([...missingRequired, ...missingPreferred]));

  const strengths: string[] = [];
  const gaps: string[] = [];
  const recommendations: string[] = [];

  if (matchedRequired.length > 0) {
    strengths.push(
      vi
        ? `Đáp ứng ${matchedRequired.length}/${job.requiredSkills.length} kỹ năng bắt buộc: ${matchedRequired.join(', ')}.`
        : `Matches ${matchedRequired.length}/${job.requiredSkills.length} required skills: ${matchedRequired.join(', ')}.`,
    );
  }
  if (matchedPreferred.length > 0) {
    strengths.push(
      vi
        ? `Có thêm kỹ năng điểm cộng: ${matchedPreferred.join(', ')}.`
        : `Bonus preferred skills matched: ${matchedPreferred.join(', ')}.`,
    );
  }
  if (signals.hasExperienceOrProjects && signals.quantifiedMetricsCount >= 1) {
    strengths.push(
      vi
        ? 'CV có dự án/kinh nghiệm thực tế kèm số liệu minh chứng.'
        : 'CV includes practical experience/projects with measurable results.',
    );
  }

  if (missingRequired.length > 0) {
    gaps.push(
      vi
        ? `Còn thiếu kỹ năng bắt buộc trong JD: ${missingRequired.join(', ')}.`
        : `Missing required JD skills: ${missingRequired.join(', ')}.`,
    );
    recommendations.push(
      vi
        ? `Nếu bạn đã từng học/làm với ${missingRequired.slice(0, 3).join(', ')}, hãy bổ sung rõ vào mục Kỹ năng và mô tả dự án trước khi nộp.`
        : `If you have exposure to ${missingRequired.slice(0, 3).join(', ')}, highlight them in your Skills and Projects before applying.`,
    );
  }
  if (onlyInProfile.length > 0) {
    recommendations.push(
      vi
        ? `Hồ sơ của bạn có ${onlyInProfile.slice(0, 3).join(', ')} nhưng CV chưa ghi; hãy thêm vào CV để nhà tuyển dụng thấy.`
        : `Your profile lists ${onlyInProfile.slice(0, 3).join(', ')} but your CV does not; add them to the CV.`,
    );
  }
  if (missingPreferred.length > 0) {
    gaps.push(
      vi
        ? `Chưa thể hiện kỹ năng ưu tiên: ${missingPreferred.slice(0, 4).join(', ')}.`
        : `Preferred skills not yet shown: ${missingPreferred.slice(0, 4).join(', ')}.`,
    );
  }
  if (signals.quantifiedMetricsCount < 2) {
    recommendations.push(
      vi
        ? 'Nên bổ sung số liệu kết quả (%, quy mô dự án, KPI) liên quan tới vị trí này trong thư giới thiệu hoặc CV.'
        : 'Add concrete metrics (%, scale, KPIs) relevant to this role in your CV or cover letter.',
    );
  }
  if (!recommendations.length) {
    recommendations.push(
      vi
        ? 'Hồ sơ đã khớp tốt với JD — bạn có thể nhấn mạnh 1–2 dự án tiêu biểu nhất trong Thư giới thiệu.'
        : 'Strong alignment with the JD — highlight your top 1–2 relevant projects in your cover letter.',
    );
  }

  const verdict = verdictFromJobScore(ruleScore);
  const summary = vi
    ? `CV của bạn phù hợp khoảng ${ruleScore}% với vị trí "${job.jobTitle}". ${
        matchedSkills.length
          ? `Khớp tốt ở: ${matchedSkills.slice(0, 4).join(', ')}.`
          : 'Mức độ trùng khớp từ khóa chuyên môn với JD hiện còn thấp.'
      } ${missingRequired.length ? `Cần lưu ý bổ sung: ${missingRequired.slice(0, 3).join(', ')}.` : ''}`
    : `Your CV matches approximately ${ruleScore}% with "${job.jobTitle}". ${
        matchedSkills.length
          ? `Matched skills: ${matchedSkills.slice(0, 4).join(', ')}.`
          : 'Keyword alignment with the JD is currently low.'
      }`;

  return {
    jobId: job.jobId,
    jobTitle: job.jobTitle,
    overallScore: ruleScore,
    ruleScore,
    semanticScore: ruleScore,
    verdict,
    mode: 'heuristic',
    model: 'deterministic-ats-v1',
    summary: summary.trim(),
    matchedSkills,
    missingSkills,
    strengths,
    gaps,
    recommendations,
    atsChecks,
    analyzedAt: new Date().toISOString(),
  };
}

const STOPWORDS = new Set([
  'cong',
  'viec',
  'thuc',
  'sinh',
  'tuyen',
  'dung',
  'vi',
  'tri',
  'yeu',
  'cau',
  'quyen',
  'loi',
  'mo',
  'ta',
  'duoc',
  'cho',
  'voi',
  'cua',
  'cac',
  'trong',
  'khong',
  'co',
  'the',
  'lam',
  'theo',
  'nhieu',
  'this',
  'that',
  'with',
  'from',
  'have',
  'will',
  'your',
  'work',
  'team',
  'role',
  'about',
  'intern',
  'internship',
]);
