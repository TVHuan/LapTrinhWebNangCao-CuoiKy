import {
  CvCanvasBlockType,
  CvDocumentMode,
  CvTemplateStyle,
  type CandidateProfile,
  type CvCanvasBlock,
  type CvSectionKey,
  type CvStructuredContent,
  type CvTheme,
  type Locale,
} from '@ltwnc/shared/client';

export interface CvTemplateDefinition {
  key: string;
  style: CvTemplateStyle;
  mode: CvDocumentMode;
  name: { vi: string; en: string };
  description: { vi: string; en: string };
  badge?: { vi: string; en: string };
  defaultTheme: CvTheme;
}

export const CV_TEMPLATES: readonly CvTemplateDefinition[] = [
  {
    key: 'professional-sidebar',
    style: CvTemplateStyle.PROFESSIONAL,
    mode: CvDocumentMode.TEMPLATE,
    name: { vi: 'Chuyên nghiệp 2 cột', en: 'Professional 2-Column' },
    description: {
      vi: 'Cột trái nền tối nổi bật thông tin & kỹ năng, cột phải rõ ràng cho học vấn và kinh nghiệm.',
      en: 'Dark sidebar highlights personal info & skills; clean right column for education and experience.',
    },
    badge: { vi: 'Phổ biến', en: 'Popular' },
    defaultTheme: {
      primaryColor: '#475569',
      fontFamily: 'sans',
      fontSize: 'md',
      lineHeight: 1.45,
    },
  },
  {
    key: 'modern-emerald',
    style: CvTemplateStyle.MODERN,
    mode: CvDocumentMode.TEMPLATE,
    name: { vi: 'Hiện đại Xanh Ngọc', en: 'Modern Emerald' },
    description: {
      vi: 'Phong cách hiện đại với điểm nhấn xanh ngọc tinh tế, bố cục thoáng dễ đọc cho sinh viên thực tập.',
      en: 'Fresh emerald accent header with balanced layout tailored for student internships.',
    },
    badge: { vi: 'Đề xuất', en: 'Recommended' },
    defaultTheme: {
      primaryColor: '#0f5d4e',
      fontFamily: 'sans',
      fontSize: 'md',
      lineHeight: 1.45,
    },
  },
  {
    key: 'simple-clean',
    style: CvTemplateStyle.SIMPLE,
    mode: CvDocumentMode.TEMPLATE,
    name: { vi: 'Đơn giản Tinh gọn', en: 'Simple & Clean' },
    description: {
      vi: 'Thiết kế 1 cột ưu tiên khả năng truyền tải nội dung đầy đủ, mạch lạc, không rườm rà.',
      en: 'Clean single-column layout focused on clear readability and concise content.',
    },
    defaultTheme: {
      primaryColor: '#0f5d4e',
      fontFamily: 'sans',
      fontSize: 'md',
      lineHeight: 1.5,
    },
  },
  {
    key: 'impressive-banner',
    style: CvTemplateStyle.IMPRESSIVE,
    mode: CvDocumentMode.TEMPLATE,
    name: { vi: 'Ấn tượng Sáng tạo', en: 'Impressive Banner' },
    description: {
      vi: 'Header phủ màu nổi bật kèm thanh kỹ năng trực quan, phù hợp vị trí sản phẩm, thiết kế, marketing.',
      en: 'Bold colored header banner with visual skill bars for product, design, or marketing roles.',
    },
    defaultTheme: {
      primaryColor: '#1d4ed8',
      fontFamily: 'sans',
      fontSize: 'md',
      lineHeight: 1.45,
    },
  },
  {
    key: 'harvard-classic',
    style: CvTemplateStyle.HARVARD,
    mode: CvDocumentMode.TEMPLATE,
    name: { vi: 'Chuẩn Harvard Học thuật', en: 'Harvard Classic' },
    description: {
      vi: 'Kiểu chữ serif trang trọng, đường kẻ mảnh theo tiêu chuẩn CV đại học Harvard & doanh nghiệp quốc tế.',
      en: 'Timeless serif typography with crisp horizontal rules following Harvard resume standards.',
    },
    defaultTheme: {
      primaryColor: '#111827',
      fontFamily: 'serif',
      fontSize: 'md',
      lineHeight: 1.4,
    },
  },
  {
    key: 'ats-standard',
    style: CvTemplateStyle.ATS,
    mode: CvDocumentMode.TEMPLATE,
    name: { vi: 'Chuẩn ATS Tối ưu lọc CV', en: 'ATS Standard' },
    description: {
      vi: 'Bố cục 1 cột tối ưu máy quét ATS, dễ trích xuất từ khóa kỹ năng và kinh nghiệm dự án.',
      en: 'Single-column ATS-optimized structure engineered for high keyword parsing accuracy.',
    },
    badge: { vi: 'ATS 100%', en: 'ATS 100%' },
    defaultTheme: {
      primaryColor: '#0f172a',
      fontFamily: 'sans',
      fontSize: 'md',
      lineHeight: 1.45,
    },
  },
  {
    key: 'canvas-starter',
    style: CvTemplateStyle.IMPRESSIVE,
    mode: CvDocumentMode.CANVAS,
    name: { vi: 'Tự thiết kế Canvas tự do', en: 'Freeform Canvas Studio' },
    description: {
      vi: 'Kéo thả, thay đổi kích thước và tự sắp xếp từng khối nội dung trên khổ giấy A4 giống Canva.',
      en: 'Drag, resize, and freely arrange blocks on an A4 canvas like Canva.',
    },
    badge: { vi: 'Canvas', en: 'Canvas' },
    defaultTheme: {
      primaryColor: '#0f5d4e',
      fontFamily: 'sans',
      fontSize: 'md',
      lineHeight: 1.45,
    },
  },
];

export const CV_COLOR_PRESETS = [
  '#0f5d4e',
  '#0f5d4e',
  '#475569',
  '#1d4ed8',
  '#7c3aed',
  '#be123c',
  '#b45309',
  '#111827',
] as const;

export const DEFAULT_SECTION_ORDER: CvSectionKey[] = [
  'summary',
  'education',
  'experience',
  'projects',
  'skills',
  'activities',
  'certificates',
];

export function getTemplateByKey(key: string): CvTemplateDefinition {
  return CV_TEMPLATES.find((t) => t.key === key) ?? CV_TEMPLATES[0]!;
}

/** CV trống: giữ cấu trúc mục, không có dữ liệu mẫu (dữ liệu mẫu chỉ dùng để xem trước mẫu). */
export function createEmptyCvContent(): CvStructuredContent {
  return {
    personal: {
      fullName: '',
      roleTitle: '',
      email: '',
      phone: '',
      location: '',
      website: '',
      dob: '',
      avatarUrl: '',
      summary: '',
    },
    education: [],
    experience: [],
    projects: [],
    skills: [],
    activities: [],
    certificates: [],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
  };
}

export function createSampleCvContent(locale: Locale): CvStructuredContent {
  if (locale === 'en') {
    return {
      personal: {
        fullName: 'Nguyen Minh Anh',
        roleTitle: 'Software Engineering Intern',
        email: 'minhanh.dev@example.com',
        phone: '0912 345 678',
        location: 'Hanoi, Vietnam',
        website: 'github.com/minhanh-dev',
        dob: '15/08/2004',
        avatarUrl: '',
        summary:
          'Final-year Computer Science student passionate about full-stack TypeScript web applications. Experienced in building REST APIs with NestJS and responsive Next.js interfaces.',
      },
      education: [
        {
          id: 'edu-1',
          school: 'Posts and Telecommunications Institute of Technology',
          major: 'Information Technology',
          period: '2022 – 2026',
          gpa: '3.45 / 4.0',
          details: 'Relevant coursework: Web Engineering, Database Systems, Software Architecture.',
        },
      ],
      experience: [
        {
          id: 'exp-1',
          company: 'AISOFT Technology JSC',
          position: 'Web Developer Intern',
          period: '06/2025 – Present',
          description:
            '- Built responsive React/TypeScript portals for enterprise workflows.\n- Designed PostgreSQL queries and REST endpoints with Node.js/NestJS.\n- Collaborated with QA and Product teams to deliver weekly releases.',
        },
      ],
      projects: [
        {
          id: 'proj-1',
          name: 'InternPath — Student Internship Portal',
          role: 'Full-stack Developer',
          period: '09/2025 – 12/2025',
          techStack: 'Next.js, NestJS, PostgreSQL, Tailwind CSS',
          link: 'github.com/minhanh-dev/internpath',
          description:
            '- Implemented bilingual job search, multi-step candidate profile, and real-time SSE notifications.\n- Improved initial client JS bundle by 40% via modular entry points.',
        },
      ],
      skills: [
        { id: 'sk-1', name: 'TypeScript / JavaScript', level: 4 },
        { id: 'sk-2', name: 'React / Next.js', level: 4 },
        { id: 'sk-3', name: 'NestJS / Node.js', level: 4 },
        { id: 'sk-4', name: 'PostgreSQL / SQL', level: 3 },
        { id: 'sk-5', name: 'Git / Docker', level: 3 },
      ],
      activities: [
        {
          id: 'act-1',
          title: 'PTIT IT Club',
          subtitle: 'Technical Mentor',
          period: '2023 – 2025',
          description: 'Mentored 40+ freshmen in JavaScript fundamentals and Git workflows.',
        },
      ],
      certificates: [
        {
          id: 'cert-1',
          title: 'TOEIC 780',
          subtitle: 'IIG Vietnam',
          period: '2025',
          description: '',
        },
      ],
      sectionOrder: [...DEFAULT_SECTION_ORDER],
      hiddenSections: [],
    };
  }

  return {
    personal: {
      fullName: 'Nguyễn Minh Anh',
      roleTitle: 'Thực tập sinh Lập trình Web',
      email: 'minhanh.dev@example.com',
      phone: '0912 345 678',
      location: 'Cầu Giấy, Hà Nội',
      website: 'github.com/minhanh-dev',
      dob: '15/08/2004',
      avatarUrl: '',
      summary:
        'Sinh viên năm cuối ngành Công nghệ thông tin yêu thích phát triển ứng dụng web Full-stack với TypeScript. Mong muốn ứng tuyển vị trí Thực tập sinh để vận dụng kiến thức React, Next.js, NestJS vào sản phẩm thực tế.',
    },
    education: [
      {
        id: 'edu-1',
        school: 'Học viện Công nghệ Bưu chính Viễn thông',
        major: 'Công nghệ thông tin (Kỹ thuật phần mềm)',
        period: '2022 – 2026',
        gpa: '3.45 / 4.0',
        details: 'Đạt học bổng khuyến khích học tập 3 học kỳ liên tiếp.',
      },
    ],
    experience: [
      {
        id: 'exp-1',
        company: 'Công ty Cổ phần Công nghệ AISOFT',
        position: 'Thực tập sinh Web Developer',
        period: '06/2025 – Hiện tại',
        description:
          '- Xây dựng giao diện web bằng React/Next.js và TypeScript theo thiết kế Figma.\n- Phát triển REST API với NestJS/PostgreSQL, viết unit test đạt coverage > 80%.\n- Phối hợp với team BA và Tester tối ưu trải nghiệm người dùng.',
      },
    ],
    projects: [
      {
        id: 'proj-1',
        name: 'InternPath – Cổng tuyển dụng thực tập',
        role: 'Full-stack Developer',
        period: '09/2025 – 12/2025',
        techStack: 'Next.js 16, NestJS, PostgreSQL, Tailwind CSS',
        link: 'github.com/minhanh-dev/internpath',
        description:
          '- Phát triển tìm kiếm việc làm đa tiêu chí, hồ sơ nhiều bước và thông báo realtime SSE.\n- Tối ưu SEO với JSON-LD JobPosting, sitemap động và giảm 40% bundle JS ban đầu.',
      },
    ],
    skills: [
      { id: 'sk-1', name: 'TypeScript / JavaScript', level: 4 },
      { id: 'sk-2', name: 'React / Next.js', level: 4 },
      { id: 'sk-3', name: 'NestJS / Node.js', level: 4 },
      { id: 'sk-4', name: 'PostgreSQL / SQL', level: 3 },
      { id: 'sk-5', name: 'Git / Docker', level: 3 },
    ],
    activities: [
      {
        id: 'act-1',
        title: 'CLB Lập trình PTIT',
        subtitle: 'Thành viên ban chuyên môn',
        period: '2023 – 2025',
        description: 'Hướng dẫn sinh viên khóa dưới về HTML/CSS, JavaScript và Git.',
      },
    ],
    certificates: [
      {
        id: 'cert-1',
        title: 'Chứng chỉ TOEIC 780',
        subtitle: 'IIG Việt Nam',
        period: '2025',
        description: '',
      },
    ],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
  };
}

/**
 * Điền CV từ Hồ sơ: các mục có trong hồ sơ (thông tin cá nhân, học vấn, dự án, kỹ năng) được
 * ghi đè đúng theo hồ sơ, hồ sơ trống thì mục đó trống. Các mục hồ sơ không quản lý
 * (kinh nghiệm, hoạt động, chứng chỉ, nơi ở) giữ nguyên nội dung người dùng đã nhập.
 */
export function profileToCvContent(
  profile: CandidateProfile,
  user: { name: string; email: string; avatarUrl?: string | null },
  locale: Locale,
  current?: CvStructuredContent,
): CvStructuredContent {
  const base = current ?? createEmptyCvContent();
  const vi = locale === 'vi';
  const basic = profile.basic;
  return {
    ...base,
    personal: {
      ...base.personal,
      fullName: user.name ?? '',
      roleTitle: basic?.headline ?? '',
      email: user.email ?? '',
      phone: basic?.phone ?? '',
      website: basic?.links?.[0]?.url ?? '',
      dob: basic?.dateOfBirth ?? '',
      avatarUrl: user.avatarUrl ?? '',
      summary: basic?.about ?? '',
    },
    education: profile.education.map((e, idx) => ({
      id: e.id || `edu-${idx + 1}`,
      school: e.school,
      major: e.major ?? '',
      period: [e.startDate, e.endDate || (vi ? 'Hiện tại' : 'Present')].filter(Boolean).join(' – '),
      gpa: e.gpa !== null && e.gpa !== undefined ? `${e.gpa}` : '',
      details: e.degree ?? '',
    })),
    projects: profile.projects.map((p, idx) => ({
      id: p.id || `proj-${idx + 1}`,
      name: p.name,
      role: p.role ?? '',
      period: [p.startDate, p.endDate || (vi ? 'Hiện tại' : 'Present')].filter(Boolean).join(' – '),
      techStack: (p.techStack ?? []).join(', '),
      link: p.url ?? '',
      description: p.description ?? '',
    })),
    skills: profile.skills.map((s, idx) => ({
      id: s.skillId || `sk-${idx + 1}`,
      name: s.name,
      level: s.level,
    })),
  };
}

/** Chuyển đổi nội dung CV có cấu trúc sang các khối Canvas (A4 794x1123) để tự do kéo thả. */
export function contentToCanvasBlocks(
  content: CvStructuredContent,
  theme: CvTheme,
  locale: Locale,
): CvCanvasBlock[] {
  const vi = locale === 'vi';
  const contactLines = [
    content.personal.phone,
    content.personal.email,
    content.personal.location,
    content.personal.website,
  ].filter(Boolean);

  const eduLines = content.education.map(
    (e) =>
      `${e.school}${e.period ? ` (${e.period})` : ''}\n${[e.major, e.gpa ? `GPA: ${e.gpa}` : ''].filter(Boolean).join(' · ')}${e.details ? `\n${e.details}` : ''}`,
  );
  const expLines = content.experience.map(
    (e) => `${e.position} — ${e.company} (${e.period})\n${e.description}`,
  );
  const projLines = content.projects.map(
    (p) =>
      `${p.name}${p.role ? ` · ${p.role}` : ''} (${p.period})${p.techStack ? `\nTech: ${p.techStack}` : ''}\n${p.description}`,
  );

  return [
    {
      id: 'cv-bg-sidebar',
      type: CvCanvasBlockType.SHAPE,
      x: 0,
      y: 0,
      w: 256,
      h: 1123,
      zIndex: 0,
      style: { backgroundColor: '#1e293b', borderRadius: 0 },
    },
    {
      id: 'cv-header-bar',
      type: CvCanvasBlockType.SHAPE,
      x: 256,
      y: 0,
      w: 538,
      h: 148,
      zIndex: 0,
      style: { backgroundColor: theme.primaryColor, borderRadius: 0 },
    },
    {
      id: 'cv-name',
      type: CvCanvasBlockType.HEADING,
      x: 288,
      y: 34,
      w: 472,
      h: 88,
      zIndex: 2,
      title: content.personal.fullName || (vi ? 'Họ và tên' : 'Full Name'),
      text: content.personal.roleTitle || (vi ? 'Vị trí ứng tuyển' : 'Target Position'),
      style: { textColor: '#ffffff', fontSize: 28, fontWeight: 'bold', align: 'left', padding: 4 },
    },
    {
      id: 'cv-avatar',
      type: CvCanvasBlockType.AVATAR,
      x: 64,
      y: 32,
      w: 128,
      h: 128,
      zIndex: 2,
      imageUrl: content.personal.avatarUrl,
      title: content.personal.fullName,
      style: { borderRadius: 64, borderColor: '#ffffff', backgroundColor: '#334155' },
    },
    {
      id: 'cv-contact',
      type: CvCanvasBlockType.CONTACT,
      x: 24,
      y: 184,
      w: 208,
      h: 170,
      zIndex: 2,
      title: vi ? 'THÔNG TIN CÁ NHÂN' : 'CONTACT',
      items: contactLines,
      style: { textColor: '#e2e8f0', fontSize: 12, padding: 8 },
    },
    {
      id: 'cv-summary',
      type: CvCanvasBlockType.TEXT,
      x: 24,
      y: 372,
      w: 208,
      h: 210,
      zIndex: 2,
      title: vi ? 'MỤC TIÊU NGHỀ NGHIỆP' : 'SUMMARY',
      text: content.personal.summary,
      style: { textColor: '#cbd5e1', fontSize: 12, padding: 8 },
    },
    {
      id: 'cv-skills',
      type: CvCanvasBlockType.SKILLS,
      x: 24,
      y: 600,
      w: 208,
      h: 260,
      zIndex: 2,
      title: vi ? 'KỸ NĂNG' : 'SKILLS',
      items: content.skills.map((s) => `${s.name} (${s.level}/5)`),
      style: { textColor: '#f8fafc', fontSize: 12, padding: 8 },
    },
    {
      id: 'cv-edu',
      type: CvCanvasBlockType.SECTION,
      x: 288,
      y: 176,
      w: 472,
      h: 180,
      zIndex: 2,
      title: vi ? 'HỌC VẤN' : 'EDUCATION',
      text: eduLines.join('\n\n'),
      style: { textColor: '#1e293b', borderColor: theme.primaryColor, fontSize: 13, padding: 8 },
    },
    {
      id: 'cv-exp',
      type: CvCanvasBlockType.SECTION,
      x: 288,
      y: 376,
      w: 472,
      h: 260,
      zIndex: 2,
      title: vi ? 'KINH NGHIỆM LÀM VIỆC' : 'EXPERIENCE',
      text: expLines.join('\n\n'),
      style: { textColor: '#1e293b', borderColor: theme.primaryColor, fontSize: 13, padding: 8 },
    },
    {
      id: 'cv-proj',
      type: CvCanvasBlockType.SECTION,
      x: 288,
      y: 656,
      w: 472,
      h: 280,
      zIndex: 2,
      title: vi ? 'DỰ ÁN NỔI BẬT' : 'PROJECTS',
      text: projLines.join('\n\n'),
      style: { textColor: '#1e293b', borderColor: theme.primaryColor, fontSize: 13, padding: 8 },
    },
  ];
}
