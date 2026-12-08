import type {
  CatalogPositionRef,
  CatalogSkillRef,
  JobMatchContext,
} from '../engines/deterministic-ats.engine';

export const BENCHMARK_POSITIONS: CatalogPositionRef[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'frontend-developer',
    nameVi: 'Lập trình Frontend',
    nameEn: 'Frontend Developer',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    slug: 'backend-developer',
    nameVi: 'Lập trình Backend',
    nameEn: 'Backend Developer',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    slug: 'fullstack-developer',
    nameVi: 'Lập trình Fullstack',
    nameEn: 'Fullstack Developer',
  },
  {
    id: '00000000-0000-4000-8000-000000000004',
    slug: 'mobile-developer',
    nameVi: 'Lập trình Mobile',
    nameEn: 'Mobile Developer',
  },
  {
    id: '00000000-0000-4000-8000-000000000005',
    slug: 'data-analyst',
    nameVi: 'Phân tích dữ liệu (Data Analyst)',
    nameEn: 'Data Analyst',
  },
  {
    id: '00000000-0000-4000-8000-000000000006',
    slug: 'ai-ml-engineer',
    nameVi: 'Kỹ sư AI / Machine Learning',
    nameEn: 'AI / ML Engineer',
  },
  {
    id: '00000000-0000-4000-8000-000000000007',
    slug: 'qa-tester',
    nameVi: 'Kiểm thử phần mềm (QA / Tester)',
    nameEn: 'QA / Tester',
  },
  {
    id: '00000000-0000-4000-8000-000000000008',
    slug: 'devops-engineer',
    nameVi: 'Kỹ sư DevOps / Cloud',
    nameEn: 'DevOps / Cloud Engineer',
  },
  {
    id: '00000000-0000-4000-8000-000000000009',
    slug: 'ui-ux-designer',
    nameVi: 'Thiết kế UI / UX',
    nameEn: 'UI / UX Designer',
  },
  {
    id: '00000000-0000-4000-8000-000000000010',
    slug: 'business-analyst',
    nameVi: 'Phân tích nghiệp vụ (BA)',
    nameEn: 'Business Analyst',
  },
  {
    id: '00000000-0000-4000-8000-000000000011',
    slug: 'digital-marketing',
    nameVi: 'Digital Marketing',
    nameEn: 'Digital Marketing',
  },
  {
    id: '00000000-0000-4000-8000-000000000012',
    slug: 'accounting-finance',
    nameVi: 'Kế toán - Tài chính',
    nameEn: 'Accounting & Finance',
  },
  {
    id: '00000000-0000-4000-8000-000000000013',
    slug: 'human-resources',
    nameVi: 'Hành chính - Nhân sự (HR)',
    nameEn: 'Human Resources',
  },
  {
    id: '00000000-0000-4000-8000-000000000014',
    slug: 'sales-business-dev',
    nameVi: 'Kinh doanh / Phát triển thị trường',
    nameEn: 'Sales & Business Dev',
  },
];

export const BENCHMARK_SKILLS: CatalogSkillRef[] = [
  { id: '10000000-0000-4000-8000-000000000001', slug: 'react', nameVi: 'React', nameEn: 'React' },
  {
    id: '10000000-0000-4000-8000-000000000002',
    slug: 'typescript',
    nameVi: 'TypeScript',
    nameEn: 'TypeScript',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    slug: 'nextjs',
    nameVi: 'Next.js',
    nameEn: 'Next.js',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    slug: 'nestjs',
    nameVi: 'NestJS',
    nameEn: 'NestJS',
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    slug: 'postgresql',
    nameVi: 'PostgreSQL',
    nameEn: 'PostgreSQL',
  },
  { id: '10000000-0000-4000-8000-000000000006', slug: 'sql', nameVi: 'SQL', nameEn: 'SQL' },
  {
    id: '10000000-0000-4000-8000-000000000007',
    slug: 'python',
    nameVi: 'Python',
    nameEn: 'Python',
  },
  {
    id: '10000000-0000-4000-8000-000000000008',
    slug: 'power-bi',
    nameVi: 'Power BI',
    nameEn: 'Power BI',
  },
  { id: '10000000-0000-4000-8000-000000000009', slug: 'figma', nameVi: 'Figma', nameEn: 'Figma' },
  { id: '10000000-0000-4000-8000-000000000010', slug: 'seo', nameVi: 'SEO', nameEn: 'SEO' },
  {
    id: '10000000-0000-4000-8000-000000000011',
    slug: 'facebook-ads',
    nameVi: 'Facebook Ads',
    nameEn: 'Facebook Ads',
  },
  { id: '10000000-0000-4000-8000-000000000012', slug: 'excel', nameVi: 'Excel', nameEn: 'Excel' },
  { id: '10000000-0000-4000-8000-000000000013', slug: 'misa', nameVi: 'MISA', nameEn: 'MISA' },
  {
    id: '10000000-0000-4000-8000-000000000014',
    slug: 'selenium',
    nameVi: 'Selenium',
    nameEn: 'Selenium',
  },
];

export interface CvReviewBenchmarkCase {
  id: string;
  domain: string;
  label: string;
  cvText: string;
  expectedScoreRange: [number, number];
  expectedTopPositionSlug: string | null;
}

export interface JobMatchBenchmarkCase {
  id: string;
  domain: string;
  label: string;
  job: JobMatchContext;
  cvText: string;
  expectedScoreRange: [number, number];
}

export interface PairwiseBenchmarkCase {
  id: string;
  domain: string;
  job: JobMatchContext;
  strongerCvText: string;
  weakerCvText: string;
}

export const CV_REVIEW_BENCHMARK_CASES: CvReviewBenchmarkCase[] = [
  {
    id: 'cv-fe-strong',
    domain: 'IT - Frontend',
    label: 'Strong Frontend Intern CV',
    cvText: `Nguyễn Minh Anh - Thực tập sinh Frontend Developer
Email: minhanh.dev@gmail.com | SĐT: 0912345678 | Hà Nội
Mục tiêu nghề nghiệp: Xây dựng giao diện web tốc độ cao bằng React, Next.js và TypeScript, tối ưu trải nghiệm người dùng.
Học vấn: Đại học Bách Khoa Hà Nội - Kỹ thuật phần mềm (2022 - 2026), GPA 3.55/4.0.
Kinh nghiệm & Dự án:
- Dự án InternPath Web Portal (Frontend Lead, 2025): Xây dựng 25 màn hình với React, Next.js, TypeScript, Tailwind CSS. Tối ưu thời gian tải trang giảm 35%, phục vụ 1200 người dùng thử nghiệm.
- Thực tập sinh Frontend tại Công ty ABC (06/2025 - 09/2025): Phát triển hệ thống quản trị React + Redux, thiết kế 40 component tái sử dụng, giảm 20% bug UI.
Kỹ năng: React, Next.js, TypeScript, JavaScript, Tailwind CSS, HTML, CSS, Git, Figma.`,
    expectedScoreRange: [75, 100],
    expectedTopPositionSlug: 'frontend-developer',
  },
  {
    id: 'cv-be-strong',
    domain: 'IT - Backend',
    label: 'Strong Backend Intern CV',
    cvText: `Trần Quốc Bảo - Backend Developer Intern
Email: quocbao.be@gmail.com | SĐT: 0987654321 | TP. Hồ Chí Minh
Mục tiêu nghề nghiệp: Phát triển hệ thống REST API ổn định với NestJS, Node.js và PostgreSQL.
Học vấn: Đại học Công nghệ Thông tin - Khoa học máy tính (2022 - 2026), GPA 3.6/4.0.
Kinh nghiệm & Dự án:
- Hệ thống đặt vé trực tuyến (Backend Developer): Thiết kế 30 REST API bằng NestJS, TypeORM, PostgreSQL và Redis cache, xử lý 500 request/s, tối ưu truy vấn giảm 45% độ trễ.
- API quản lý kho hàng (Node.js, Express, Docker): Triển khai CI/CD với GitHub Actions, viết 120 unit test đạt 88% coverage.
Kỹ năng: NestJS, Node.js, TypeScript, PostgreSQL, Redis, Docker, REST API, SQL.`,
    expectedScoreRange: [75, 100],
    expectedTopPositionSlug: 'backend-developer',
  },
  {
    id: 'cv-da-strong',
    domain: 'Data Analytics',
    label: 'Strong Data Analyst CV',
    cvText: `Lê Thu Hà - Thực tập sinh Phân tích dữ liệu (Data Analyst)
Email: thuha.data@gmail.com | SĐT: 0909123456 | Hà Nội
Mục tiêu nghề nghiệp: Ứng dụng SQL, Python và Power BI để phân tích dữ liệu kinh doanh, xây dựng dashboard hỗ trợ ra quyết định.
Học vấn: Đại học Kinh tế Quốc dân - Khoa học dữ liệu trong kinh tế (2022 - 2026), GPA 3.7/4.0.
Kinh nghiệm & Dự án:
- Phân tích hành vi khách hàng E-commerce (Python, Pandas, SQL): Xử lý 250000 bản ghi giao dịch, xây dựng 6 dashboard Power BI giúp xác định nhóm khách hàng mang lại 40% doanh thu.
- Thực tập phân tích dữ liệu tại Retail Corp: Tự động hóa báo cáo Excel hàng tuần giảm 60% thời gian tổng hợp.
Kỹ năng: SQL, Python, Pandas, Power BI, Tableau, Excel, BigQuery, Thống kê.`,
    expectedScoreRange: [75, 100],
    expectedTopPositionSlug: 'data-analyst',
  },
  {
    id: 'cv-mkt-strong',
    domain: 'Digital Marketing',
    label: 'Strong Digital Marketing CV',
    cvText: `Phạm Khánh Linh - Thực tập sinh Digital Marketing
Email: khanhlinh.mkt@gmail.com | SĐT: 0934567890 | TP. Hồ Chí Minh
Mục tiêu nghề nghiệp: Phát triển chiến dịch quảng cáo đa kênh SEO, Facebook Ads và Content Marketing mang lại tăng trưởng doanh thu thực tế.
Học vấn: Đại học Kinh tế TP.HCM - Chuyên ngành Marketing (2022 - 2026), GPA 3.45/4.0.
Kinh nghiệm & Dự án:
- Chiến dịch ra mắt sản phẩm mỹ phẩm (Digital Marketing Intern): Quản lý ngân sách 50 triệu VND trên Facebook Ads và TikTok Ads, đạt ROAS 3.5x, tăng 42% lượng đơn hàng trong 2 tháng.
- Dự án SEO Website thương mại điện tử: Tối ưu 35 bài viết chuẩn SEO giúp tăng 85% organic traffic sau 3 tháng.
Kỹ năng: Digital Marketing, SEO, Facebook Ads, Google Ads, TikTok Ads, Content Marketing, Google Analytics, Canva.`,
    expectedScoreRange: [75, 100],
    expectedTopPositionSlug: 'digital-marketing',
  },
  {
    id: 'cv-acc-strong',
    domain: 'Accounting & Finance',
    label: 'Strong Accounting Intern CV',
    cvText: `Nguyễn Thị Hương - Thực tập sinh Kế toán - Tài chính
Email: huong.ketoan@gmail.com | SĐT: 0978112233 | Hà Nội
Mục tiêu nghề nghiệp: Trở thành Kế toán tổng hợp nắm vững nghiệp vụ thuế GTGT, hạch toán chứng từ và lập báo cáo tài chính chính xác.
Học vấn: Học viện Tài chính - Chuyên ngành Kế toán doanh nghiệp (2022 - 2026), GPA 3.65/4.0.
Kinh nghiệm & Dự án:
- Thực tập sinh Kế toán tại Công ty TNHH Sen Việt (03/2025 - 08/2025): Kiểm tra đối soát 400 hóa đơn đầu vào/đầu ra mỗi tháng trên phần mềm MISA, hỗ trợ kê khai thuế GTGT và theo dõi công nợ 120 khách hàng, giảm 25% sai sót đối chiếu.
- Đồ án phân tích báo cáo tài chính doanh nghiệp niêm yết bằng Excel nâng cao.
Kỹ năng: Kế toán tổng hợp, MISA, FAST, Excel, Thuế GTGT, Thuế TNDN, Báo cáo tài chính, Hạch toán công nợ.`,
    expectedScoreRange: [75, 100],
    expectedTopPositionSlug: 'accounting-finance',
  },
  {
    id: 'cv-hr-strong',
    domain: 'Human Resources',
    label: 'Strong HR Intern CV',
    cvText: `Đỗ Ngọc Mai - Thực tập sinh Hành chính - Nhân sự (HR)
Email: ngocmai.hr@gmail.com | SĐT: 0966778899 | Đà Nẵng
Mục tiêu nghề nghiệp: Hỗ trợ tuyển dụng nhân sự, quản lý hồ sơ C&B và xây dựng văn hóa doanh nghiệp tích cực.
Học vấn: Đại học Kinh tế Đà Nẵng - Quản trị nhân lực (2022 - 2026), GPA 3.5/4.0.
Kinh nghiệm & Dự án:
- Thực tập sinh Tuyển dụng tại Công ty Công nghệ XYZ (6 tháng): Sàng lọc 300 hồ sơ ứng viên, sắp xếp 85 buổi phỏng vấn, hỗ trợ onboarding cho 18 nhân sự mới đạt tỷ lệ hài lòng 92%.
- Hỗ trợ chấm công, theo dõi hồ sơ BHXH và tổ chức 4 sự kiện gắn kết nội bộ quy mô 150 người.
Kỹ năng: Tuyển dụng, Recruitment, Onboarding, Chấm công, C&B, BHXH, Luật lao động, Excel, Giao tiếp.`,
    expectedScoreRange: [75, 100],
    expectedTopPositionSlug: 'human-resources',
  },
  {
    id: 'cv-uiux-strong',
    domain: 'UI/UX Design',
    label: 'Strong UI/UX Designer CV',
    cvText: `Vũ Hoàng Nam - Thực tập sinh Thiết kế UI/UX
Email: nam.ux@gmail.com | SĐT: 0911223344 | Hà Nội
Mục tiêu nghề nghiệp: Thiết kế sản phẩm số trực quan, xây dựng Design System và tối ưu luồng trải nghiệm người dùng.
Học vấn: Đại học Mỹ thuật Công nghiệp - Thiết kế đồ họa (2022 - 2026), GPA 3.4/4.0.
Kinh nghiệm & Dự án:
- Thiết kế ứng dụng đặt lịch khám bệnh (Figma): Thực hiện User Research với 30 người dùng, vẽ Wireframe, Prototype tương tác 45 màn hình, rút ngắn 40% thời gian thao tác đặt lịch.
- Xây dựng Design System gồm 60 component chuẩn trên Figma và bàn giao cho đội ngũ Frontend.
Kỹ năng: Figma, UI/UX, Wireframe, Prototype, Design System, User Research, Usability Testing, Adobe XD, Photoshop.`,
    expectedScoreRange: [75, 100],
    expectedTopPositionSlug: 'ui-ux-designer',
  },
  {
    id: 'cv-qa-strong',
    domain: 'QA / Tester',
    label: 'Strong QA / Tester CV',
    cvText: `Bùi Thanh Tùng - Thực tập sinh Kiểm thử phần mềm (QA / Tester)
Email: tung.qa@gmail.com | SĐT: 0944556677 | TP. Hồ Chí Minh
Mục tiêu nghề nghiệp: Đảm bảo chất lượng sản phẩm phần mềm thông qua kiểm thử thủ công và tự động hóa với Selenium, Playwright và Postman.
Học vấn: Đại học FPT - Kỹ thuật phần mềm (2022 - 2026), GPA 3.3/4.0.
Kinh nghiệm & Dự án:
- Dự án kiểm thử hệ thống thương mại điện tử: Viết 180 Test Case chức năng, phát hiện và báo cáo 45 bug trên Jira, xây dựng 30 kịch bản Automation Test bằng Playwright và kiểm thử 25 API với Postman.
Kỹ năng: Manual Test, Automation Test, Test Case, Selenium, Playwright, Postman, Jira, SQL.`,
    expectedScoreRange: [72, 100],
    expectedTopPositionSlug: 'qa-tester',
  },
  {
    id: 'cv-weak-sparse',
    domain: 'Weak / Incomplete',
    label: 'Very Sparse Incomplete CV',
    cvText: `Nguyễn Văn A. Sinh viên năm 3 muốn tìm việc thực tập. Chăm chỉ, ham học hỏi, chịu được áp lực công việc.`,
    expectedScoreRange: [0, 42],
    expectedTopPositionSlug: null,
  },
];

const FE_JOB: JobMatchContext = {
  jobId: '20000000-0000-4000-8000-000000000001',
  jobTitle: 'Thực tập sinh Frontend Developer (React / Next.js)',
  description:
    'Tham gia phát triển giao diện web hiện đại bằng React, Next.js, TypeScript và Tailwind CSS.',
  requirements: 'Có kiến thức về React, TypeScript, HTML/CSS, biết dùng Git và REST API.',
  requiredSkills: ['React', 'TypeScript', 'Next.js'],
  preferredSkills: ['Figma'],
  positionSlug: 'frontend-developer',
  positionName: 'Lập trình Frontend',
};

const ACC_JOB: JobMatchContext = {
  jobId: '20000000-0000-4000-8000-000000000002',
  jobTitle: 'Thực tập sinh Kế toán Tổng hợp',
  description:
    'Hỗ trợ kiểm tra hóa đơn chứng từ, hạch toán phần mềm MISA, kê khai thuế GTGT và đối chiếu công nợ.',
  requirements:
    'Sinh viên chuyên ngành Kế toán/Tài chính, thành thạo Excel, biết sử dụng MISA là lợi thế.',
  requiredSkills: ['Excel', 'MISA'],
  preferredSkills: [],
  positionSlug: 'accounting-finance',
  positionName: 'Kế toán - Tài chính',
};

const MKT_JOB: JobMatchContext = {
  jobId: '20000000-0000-4000-8000-000000000003',
  jobTitle: 'Thực tập sinh Digital Marketing (SEO & Ads)',
  description:
    'Lập kế hoạch và tối ưu chiến dịch Facebook Ads, viết bài chuẩn SEO và phân tích số liệu chiến dịch.',
  requirements: 'Yêu thích Digital Marketing, có kinh nghiệm chạy Facebook Ads hoặc viết bài SEO.',
  requiredSkills: ['SEO', 'Facebook Ads'],
  preferredSkills: [],
  positionSlug: 'digital-marketing',
  positionName: 'Digital Marketing',
};

const DA_JOB: JobMatchContext = {
  jobId: '20000000-0000-4000-8000-000000000004',
  jobTitle: 'Thực tập sinh Data Analyst (SQL / Python / Power BI)',
  description:
    'Truy vấn dữ liệu bằng SQL, phân tích bằng Python và trực quan hóa báo cáo trên Power BI.',
  requirements: 'Thành thạo SQL, biết Python và Power BI hoặc Excel phân tích dữ liệu.',
  requiredSkills: ['SQL', 'Python', 'Power BI'],
  preferredSkills: ['Excel'],
  positionSlug: 'data-analyst',
  positionName: 'Phân tích dữ liệu (Data Analyst)',
};

const cvById = (id: string) => CV_REVIEW_BENCHMARK_CASES.find((c) => c.id === id)?.cvText ?? '';

export const JOB_MATCH_BENCHMARK_CASES: JobMatchBenchmarkCase[] = [
  {
    id: 'match-fe-high',
    domain: 'IT - Frontend',
    label: 'Frontend CV vs Frontend JD (High Match)',
    job: FE_JOB,
    cvText: cvById('cv-fe-strong'),
    expectedScoreRange: [75, 100],
  },
  {
    id: 'match-fe-cross-mismatch',
    domain: 'Cross-Domain Mismatch',
    label: 'Accounting CV vs Frontend JD (Mismatch)',
    job: FE_JOB,
    cvText: cvById('cv-acc-strong'),
    expectedScoreRange: [0, 30],
  },
  {
    id: 'match-acc-high',
    domain: 'Accounting',
    label: 'Accounting CV vs Accounting JD (High Match)',
    job: ACC_JOB,
    cvText: cvById('cv-acc-strong'),
    expectedScoreRange: [75, 100],
  },
  {
    id: 'match-acc-cross-mismatch',
    domain: 'Cross-Domain Mismatch',
    label: 'Frontend CV vs Accounting JD (Mismatch)',
    job: ACC_JOB,
    cvText: cvById('cv-fe-strong'),
    expectedScoreRange: [0, 30],
  },
  {
    id: 'match-mkt-high',
    domain: 'Digital Marketing',
    label: 'Marketing CV vs Marketing JD (High Match)',
    job: MKT_JOB,
    cvText: cvById('cv-mkt-strong'),
    expectedScoreRange: [75, 100],
  },
  {
    id: 'match-da-high',
    domain: 'Data Analytics',
    label: 'Data Analyst CV vs Data Analyst JD (High Match)',
    job: DA_JOB,
    cvText: cvById('cv-da-strong'),
    expectedScoreRange: [75, 100],
  },
  {
    id: 'match-weak-cv',
    domain: 'Weak CV',
    label: 'Empty/Sparse CV vs Frontend JD (Low Match)',
    job: FE_JOB,
    cvText: cvById('cv-weak-sparse'),
    expectedScoreRange: [0, 32],
  },
];

export const PAIRWISE_BENCHMARK_CASES: PairwiseBenchmarkCase[] = [
  {
    id: 'pair-fe',
    domain: 'IT - Frontend',
    job: FE_JOB,
    strongerCvText: cvById('cv-fe-strong'),
    weakerCvText: cvById('cv-acc-strong'),
  },
  {
    id: 'pair-acc',
    domain: 'Accounting',
    job: ACC_JOB,
    strongerCvText: cvById('cv-acc-strong'),
    weakerCvText: cvById('cv-fe-strong'),
  },
  {
    id: 'pair-mkt',
    domain: 'Digital Marketing',
    job: MKT_JOB,
    strongerCvText: cvById('cv-mkt-strong'),
    weakerCvText: cvById('cv-be-strong'),
  },
  {
    id: 'pair-da',
    domain: 'Data Analytics',
    job: DA_JOB,
    strongerCvText: cvById('cv-da-strong'),
    weakerCvText: cvById('cv-hr-strong'),
  },
  {
    id: 'pair-fe-vs-sparse',
    domain: 'Frontend vs Sparse',
    job: FE_JOB,
    strongerCvText: cvById('cv-fe-strong'),
    weakerCvText: cvById('cv-weak-sparse'),
  },
];
