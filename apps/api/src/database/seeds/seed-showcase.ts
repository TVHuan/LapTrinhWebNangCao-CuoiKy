/**
 * Idempotent, non-destructive showcase seed:
 * Upserts 14 top Vietnam & Global companies (with crisp logos) + 20 rich multi-industry internship
 * postings (VI + EN) linked to real positions, industries, locations, and skills.
 * Safe to run on both local DB and Neon production DB without touching existing user data.
 */
import {
  CompanyStatus,
  JobStatus,
  Role,
  UserStatus,
  WorkMode,
  normalizeSearchText,
  type CompanySize,
} from '@ltwnc/shared';
import { PasswordService } from '../../modules/auth/password.service';
import { CompanyTranslation } from '../../modules/companies/entities/company-translation.entity';
import { Company } from '../../modules/companies/entities/company.entity';
import { JobSkill } from '../../modules/jobs/entities/job-skill.entity';
import { JobTranslation } from '../../modules/jobs/entities/job-translation.entity';
import { Job } from '../../modules/jobs/entities/job.entity';
import { Industry } from '../../modules/meta/entities/industry.entity';
import { Location } from '../../modules/meta/entities/location.entity';
import { Position } from '../../modules/meta/entities/position.entity';
import { Skill } from '../../modules/meta/entities/skill.entity';
import { User } from '../../modules/users/entities/user.entity';
import dataSource from '../data-source';

interface ShowcaseCompanyDef {
  key: string;
  email: string;
  nameVi: string;
  nameEn: string;
  slugVi: string;
  slugEn: string;
  domain: string;
  website: string;
  size: CompanySize;
  locationCode: string;
  industrySlug: string;
  address: string;
  descVi: string;
  descEn: string;
}

interface ShowcaseJobDef {
  shortId: string;
  companyKey: string;
  positionSlug: string;
  locationCode: string;
  workMode: WorkMode;
  salaryMin: number;
  salaryMax: number;
  quantity: number;
  address: string;
  skillSlugs: string[];
  titleVi: string;
  titleEn: string;
  descVi: string;
  reqVi: string;
  benVi: string;
  descEn: string;
  reqEn: string;
  benEn: string;
}

const SHOWCASE_COMPANIES: ShowcaseCompanyDef[] = [
  {
    key: 'fpt-software',
    email: 'hr.fptsoftware@showcase.internpath.vn',
    nameVi: 'FPT Software',
    nameEn: 'FPT Software',
    slugVi: 'fpt-software-vn',
    slugEn: 'fpt-software',
    domain: 'fptsoftware.com',
    website: 'https://fptsoftware.com',
    size: '500+',
    locationCode: 'ha-noi',
    industrySlug: 'it-software',
    address: 'Khu Công nghệ cao Hòa Lạc, Thạch Thất, Hà Nội',
    descVi:
      'FPT Software là công ty cung cấp dịch vụ công nghệ và chuyển đổi số hàng đầu Việt Nam với hơn 30.000 kỹ sư tại 30 quốc gia, đối tác chiến lược của nhiều tập đoàn Fortune 500.',
    descEn:
      'FPT Software is Vietnam’s leading global IT services and digital transformation provider with 30,000+ engineers across 30 countries.',
  },
  {
    key: 'vng-corp',
    email: 'hr.vng@showcase.internpath.vn',
    nameVi: 'VNG Corporation',
    nameEn: 'VNG Corporation',
    slugVi: 'vng-corporation-vn',
    slugEn: 'vng-corporation',
    domain: 'vng.com.vn',
    website: 'https://vng.com.vn',
    size: '500+',
    locationCode: 'ho-chi-minh',
    industrySlug: 'it-software',
    address: 'VNG Campus, Khu Chế Xuất Tân Thuận, Quận 7, TP. Hồ Chí Minh',
    descVi:
      'VNG là kỳ lân công nghệ tiên phong tại Việt Nam sở hữu hệ sinh thái Zalo, ZaloPay, VNG Cloud và VNGGames phục vụ hàng trăm triệu người dùng Đông Nam Á.',
    descEn:
      'VNG is Vietnam’s pioneering tech unicorn behind Zalo, ZaloPay, VNG Cloud, and VNGGames serving hundreds of millions of users.',
  },
  {
    key: 'viettel-digital',
    email: 'hr.viettel@showcase.internpath.vn',
    nameVi: 'Viettel Digital (Viettel Money)',
    nameEn: 'Viettel Digital Services',
    slugVi: 'viettel-digital-vn',
    slugEn: 'viettel-digital',
    domain: 'viettel.vn',
    website: 'https://viettelmoney.vn',
    size: '500+',
    locationCode: 'ha-noi',
    industrySlug: 'fintech',
    address: 'Tòa nhà Viettel, Lô D26 Cầu Giấy, Hà Nội',
    descVi:
      'Tổng công ty Dịch vụ số Viettel tiên phong xây dựng hệ sinh thái tài chính số Viettel Money, dữ liệu lớn và thanh toán không tiền mặt hàng đầu Việt Nam.',
    descEn:
      'Viettel Digital spearheads Vietnam’s digital finance ecosystem with Viettel Money, big data analytics, and nationwide cashless payments.',
  },
  {
    key: 'shopee-vn',
    email: 'hr.shopee@showcase.internpath.vn',
    nameVi: 'Shopee Việt Nam',
    nameEn: 'Shopee Vietnam',
    slugVi: 'shopee-viet-nam',
    slugEn: 'shopee-vietnam',
    domain: 'shopee.vn',
    website: 'https://careers.shopee.vn',
    size: '500+',
    locationCode: 'ho-chi-minh',
    industrySlug: 'ecommerce',
    address: 'Saigon Centre, 67 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
    descVi:
      'Shopee là nền tảng thương mại điện tử hàng đầu Đông Nam Á và Đài Loan, mang đến môi trường thực tập năng động về công nghệ, vận hành, dữ liệu và marketing.',
    descEn:
      'Shopee is the leading e-commerce platform in Southeast Asia and Taiwan, offering fast-paced internships across engineering, data, ops, and marketing.',
  },
  {
    key: 'momo-vn',
    email: 'hr.momo@showcase.internpath.vn',
    nameVi: 'MoMo (M_Service)',
    nameEn: 'MoMo (M_Service)',
    slugVi: 'momo-m-service-vn',
    slugEn: 'momo-m-service',
    domain: 'momo.vn',
    website: 'https://momo.vn',
    size: '500+',
    locationCode: 'ho-chi-minh',
    industrySlug: 'fintech',
    address: 'Phú Mỹ Hưng Tower, 8 Hoàng Văn Thái, Quận 7, TP. Hồ Chí Minh',
    descVi:
      'Siêu ứng dụng tài chính số hàng đầu Việt Nam với hơn 30 triệu người dùng, dẫn đầu về thanh toán di động, AI chấm điểm tín dụng và dịch vụ tài chính cá nhân.',
    descEn:
      'Vietnam’s #1 financial super-app serving 30M+ users across mobile payments, AI credit scoring, and consumer fintech.',
  },
  {
    key: 'nab-vietnam',
    email: 'hr.nab@showcase.internpath.vn',
    nameVi: 'NAB Innovation Centre Vietnam',
    nameEn: 'NAB Innovation Centre Vietnam',
    slugVi: 'nab-innovation-centre-vn',
    slugEn: 'nab-innovation-centre-vietnam',
    domain: 'nab.com.au',
    website: 'https://www.nab.com.au',
    size: '500+',
    locationCode: 'ho-chi-minh',
    industrySlug: 'fintech',
    address: 'Etown Central, 11 Đoàn Văn Bơ, Quận 4, TP. Hồ Chí Minh',
    descVi:
      'Trung tâm Công nghệ của Ngân hàng Quốc gia Úc (NAB) tại Việt Nam, nổi tiếng với chương trình StarCamp đào tạo kỹ sư Cloud, Fullstack và Data chuẩn quốc tế.',
    descEn:
      'National Australia Bank’s flagship technology hub in Vietnam, renowned for its StarCamp engineering academy in Cloud, Fullstack, and Data.',
  },
  {
    key: 'techcombank',
    email: 'hr.techcombank@showcase.internpath.vn',
    nameVi: 'Ngân hàng Techcombank',
    nameEn: 'Techcombank',
    slugVi: 'techcombank-vn',
    slugEn: 'techcombank',
    domain: 'techcombank.com',
    website: 'https://techcombank.com',
    size: '500+',
    locationCode: 'ha-noi',
    industrySlug: 'banking-finance',
    address: 'Số 6 Quang Trung, Hoàn Kiếm, Hà Nội',
    descVi:
      'Ngân hàng TMCP Kỹ Thương Việt Nam dẫn đầu chuyển đổi số ngành ngân hàng với nền tảng dữ liệu lớn, cloud banking và chương trình thực tập sinh tài năng hàng năm.',
    descEn:
      'Vietnam Technological and Commercial Joint Stock Bank, pioneering digital banking, cloud infrastructure, and data-driven financial products.',
  },
  {
    key: 'tiki-vn',
    email: 'hr.tiki@showcase.internpath.vn',
    nameVi: 'Tiki Corporation',
    nameEn: 'Tiki Corporation',
    slugVi: 'tiki-corporation-vn',
    slugEn: 'tiki-corporation',
    domain: 'tiki.vn',
    website: 'https://tiki.vn',
    size: '500+',
    locationCode: 'ho-chi-minh',
    industrySlug: 'ecommerce',
    address: 'Viettel Complex, 285 Cách Mạng Tháng 8, Quận 10, TP. Hồ Chí Minh',
    descVi:
      'Nền tảng thương mại điện tử Việt Nam tiên phong dịch vụ giao nhanh TikiNOW, hệ sinh thái logistics thông minh và đội ngũ kỹ sư sản phẩm giàu kinh nghiệm.',
    descEn:
      'Leading Vietnamese e-commerce platform known for TikiNOW express delivery, smart logistics, and customer-centric product engineering.',
  },
  {
    key: 'google-global',
    email: 'hr.google@showcase.internpath.vn',
    nameVi: 'Google',
    nameEn: 'Google',
    slugVi: 'google-global-vn',
    slugEn: 'google',
    domain: 'google.com',
    website: 'https://careers.google.com',
    size: '500+',
    locationCode: 'ho-chi-minh',
    industrySlug: 'it-software',
    address: 'TP. Hồ Chí Minh / Remote (APAC)',
    descVi:
      'Tập đoàn công nghệ hàng đầu thế giới trong lĩnh vực Tìm kiếm, Cloud, Android và Trí tuệ nhân tạo (Gemini AI), mở rộng nhiều cơ hội thực tập khu vực APAC.',
    descEn:
      'Global technology leader in Search, Cloud, Android, and Artificial Intelligence (Gemini), offering APAC internship tracks.',
  },
  {
    key: 'microsoft-global',
    email: 'hr.microsoft@showcase.internpath.vn',
    nameVi: 'Microsoft',
    nameEn: 'Microsoft',
    slugVi: 'microsoft-global-vn',
    slugEn: 'microsoft',
    domain: 'microsoft.com',
    website: 'https://careers.microsoft.com',
    size: '500+',
    locationCode: 'ha-noi',
    industrySlug: 'it-software',
    address: 'Capital Place, 29 Liễu Giai, Ba Đình, Hà Nội',
    descVi:
      'Tập đoàn phần mềm và điện toán đám mây toàn cầu với Azure, Copilot AI, GitHub và Microsoft 365, trao cơ hội làm việc cùng đội ngũ kỹ sư quốc tế.',
    descEn:
      'Global cloud and AI powerhouse behind Azure, Copilot, GitHub, and Microsoft 365, welcoming ambitious student interns.',
  },
  {
    key: 'grab-global',
    email: 'hr.grab@showcase.internpath.vn',
    nameVi: 'Grab',
    nameEn: 'Grab',
    slugVi: 'grab-vietnam-vn',
    slugEn: 'grab',
    domain: 'grab.com',
    website: 'https://grab.careers',
    size: '500+',
    locationCode: 'ho-chi-minh',
    industrySlug: 'it-software',
    address: 'Mapletree Business Centre, Quận 7, TP. Hồ Chí Minh',
    descVi:
      'Siêu ứng dụng hàng đầu Đông Nam Á về di chuyển, giao nhận và dịch vụ tài chính, sở hữu trung tâm R&D mạnh về Bản đồ, Data Science và Mobile.',
    descEn:
      'Southeast Asia’s leading super-app for mobility, deliveries, and financial services with a world-class R&D center.',
  },
  {
    key: 'nvidia-global',
    email: 'hr.nvidia@showcase.internpath.vn',
    nameVi: 'NVIDIA',
    nameEn: 'NVIDIA',
    slugVi: 'nvidia-global-vn',
    slugEn: 'nvidia',
    domain: 'nvidia.com',
    website: 'https://www.nvidia.com/en-us/about-nvidia/careers',
    size: '500+',
    locationCode: 'ha-noi',
    industrySlug: 'it-software',
    address: 'Trung tâm R&D AI, Hà Nội / Remote',
    descVi:
      'Tập đoàn tiên phong toàn cầu về GPU, Deep Learning và hạ tầng điện toán AI, đang mở rộng trung tâm nghiên cứu và phát triển AI tại Việt Nam.',
    descEn:
      'World leader in accelerated computing, GPU architectures, and AI platforms, expanding AI R&D opportunities in Vietnam.',
  },
  {
    key: 'samsung-srv',
    email: 'hr.samsung@showcase.internpath.vn',
    nameVi: 'Samsung R&D Vietnam (SRV)',
    nameEn: 'Samsung R&D Center Vietnam (SRV)',
    slugVi: 'samsung-rd-vietnam',
    slugEn: 'samsung-rd-vietnam-en',
    domain: 'samsung.com',
    website: 'https://samsungcareers.com.vn',
    size: '500+',
    locationCode: 'ha-noi',
    industrySlug: 'it-software',
    address: 'Khu đô thị Tây Hồ Tây, Bắc Từ Liêm, Hà Nội',
    descVi:
      'Trung tâm Nghiên cứu & Phát triển lớn nhất Đông Nam Á của Samsung, chuyên phát triển phần mềm Galaxy AI, Android, 5G và giải pháp kiểm thử tự động.',
    descEn:
      'Samsung’s largest R&D center in Southeast Asia, building Galaxy AI, Android software, 5G networking, and automated QA systems.',
  },
  {
    key: 'bosch-bgsv',
    email: 'hr.bosch@showcase.internpath.vn',
    nameVi: 'Bosch Global Software Technologies',
    nameEn: 'Bosch Global Software Technologies Vietnam',
    slugVi: 'bosch-global-software-vn',
    slugEn: 'bosch-global-software',
    domain: 'bosch.com',
    website: 'https://www.bosch.com.vn',
    size: '500+',
    locationCode: 'ho-chi-minh',
    industrySlug: 'it-software',
    address: 'Etown 2, 364 Cộng Hòa, Tân Bình, TP. Hồ Chí Minh',
    descVi:
      'Trung tâm phần mềm toàn cầu của Tập đoàn Bosch (Đức) tại Việt Nam, phát triển phần mềm ô tô thông minh, IoT, Cloud và giải pháp doanh nghiệp.',
    descEn:
      'Bosch’s global software engineering center in Vietnam focusing on automotive software, IoT, cloud, and enterprise systems.',
  },
];

const SHOWCASE_JOBS: ShowcaseJobDef[] = [
  {
    shortId: 'shw001',
    companyKey: 'vng-corp',
    positionSlug: 'frontend-developer',
    locationCode: 'ho-chi-minh',
    workMode: WorkMode.HYBRID,
    salaryMin: 8000000,
    salaryMax: 12000000,
    quantity: 4,
    address: 'VNG Campus, Quận 7, TP. Hồ Chí Minh',
    skillSlugs: ['react', 'typescript', 'nextjs', 'tailwind-css'],
    titleVi: 'Thực tập sinh Frontend Developer (React / Next.js)',
    titleEn: 'Frontend Developer Intern (React / Next.js)',
    descVi:
      '## Mô tả công việc\n- Tham gia phát triển giao diện web hiệu năng cao cho hệ sinh thái sản phẩm Zalo & VNG Cloud bằng React, Next.js và TypeScript.\n- Phối hợp trực tiếp với đội UI/UX Designer và Backend để hoàn thiện các tính năng người dùng cuối.\n- Tối ưu Core Web Vitals (LCP, CLS), viết unit test và tham gia code review cùng Senior Engineer.',
    reqVi:
      '- Sinh viên năm 3–4 chuyên ngành CNTT / Kỹ thuật phần mềm hoặc tương đương.\n- Nắm vững HTML5, CSS3, JavaScript (ES6+), TypeScript và React.\n- Có đồ án cá nhân dùng Next.js hoặc Tailwind CSS là điểm cộng lớn.\n- Có thể thực tập tối thiểu 4 ngày/tuần trong 3–6 tháng.',
    benVi:
      '- Trợ cấp thực tập 8 – 12 triệu VND/tháng + phụ cấp gửi xe, ăn trưa tại VNG Campus.\n- Được mentor 1-1 bởi Tech Lead, lộ trình lên Fresher/Junior sau kỳ thực tập.\n- Phòng gym, thư viện và khu giải trí miễn phí tại văn phòng.',
    descEn:
      '## Responsibilities\n- Build high-performance web interfaces for Zalo & VNG Cloud using React, Next.js, and TypeScript.\n- Collaborate closely with UI/UX Designers and Backend engineers on end-to-end features.\n- Optimize Core Web Vitals and participate in daily code reviews.',
    reqEn:
      '- 3rd or 4th-year CS/SE student.\n- Solid grasp of TypeScript, React, HTML5/CSS3, and Git.\n- Portfolio projects with Next.js or Tailwind CSS are a strong plus.',
    benEn:
      '- Monthly allowance 8–12M VND + free campus gym and lunch support.\n- 1-on-1 mentorship and fast-track full-time conversion.',
  },
  {
    shortId: 'shw002',
    companyKey: 'fpt-software',
    positionSlug: 'backend-developer',
    locationCode: 'ha-noi',
    workMode: WorkMode.ONSITE,
    salaryMin: 6000000,
    salaryMax: 10000000,
    quantity: 6,
    address: 'F-Ville 2, Khu CNC Hòa Lạc, Hà Nội',
    skillSlugs: ['nodejs', 'nestjs', 'postgresql', 'docker'],
    titleVi: 'Thực tập sinh Backend Developer (Node.js / NestJS)',
    titleEn: 'Backend Developer Intern (Node.js / NestJS)',
    descVi:
      '## Mô tả công việc\n- Xây dựng và tối ưu RESTful API, microservices bằng Node.js, NestJS và PostgreSQL cho các dự án chuyển đổi số khách hàng Nhật Bản & Âu Mỹ.\n- Thiết kế schema cơ sở dữ liệu, viết migration, xử lý xác thực JWT và tối ưu truy vấn SQL.\n- Tham gia quy trình Agile/Scrum, viết test tự động và triển khai qua Docker.',
    reqVi:
      '- Nắm chắc lập trình hướng đối tượng, cấu trúc dữ liệu và giải thuật.\n- Có kinh nghiệm làm đồ án với Node.js / Express hoặc NestJS và SQL (PostgreSQL/MySQL).\n- Đọc hiểu tài liệu kỹ thuật tiếng Anh tốt.',
    benVi:
      '- Trợ cấp 6 – 10 triệu VND/tháng + xe bus đưa đón miễn phí từ nội thành Hà Nội.\n- Tham gia đào tạo miễn phí các chứng chỉ Cloud (AWS/Azure) và ngoại ngữ.\n- Cơ hội ký hợp đồng nhân viên chính thức ngay khi tốt nghiệp.',
    descEn:
      '## Responsibilities\n- Develop and optimize RESTful APIs and microservices using Node.js, NestJS, and PostgreSQL.\n- Design database schemas, write migrations, and maintain unit/integration tests.',
    reqEn:
      '- Strong OOP and SQL fundamentals.\n- Project experience with Node.js/NestJS and PostgreSQL/MySQL.',
    benEn:
      '- 6–10M VND allowance + free shuttle bus from Hanoi center.\n- Sponsored AWS/Azure certification training.',
  },
  {
    shortId: 'shw003',
    companyKey: 'nab-vietnam',
    positionSlug: 'fullstack-developer',
    locationCode: 'ho-chi-minh',
    workMode: WorkMode.HYBRID,
    salaryMin: 10000000,
    salaryMax: 14000000,
    quantity: 5,
    address: 'Etown Central, Quận 4, TP. Hồ Chí Minh',
    skillSlugs: ['react', 'nodejs', 'typescript', 'aws'],
    titleVi: 'Thực tập sinh Fullstack Engineer (StarCamp Academy)',
    titleEn: 'Fullstack Software Engineer Intern (StarCamp)',
    descVi:
      '## Mô tả công việc\n- Tham gia chương trình đào tạo thực chiến StarCamp: xây dựng ứng dụng ngân hàng số hiện đại với React, TypeScript, Node.js và AWS Cloud.\n- Thiết kế kiến trúc Clean Architecture, áp dụng CI/CD và tiêu chuẩn bảo mật ngân hàng quốc tế.\n- Làm việc trong môi trường hoàn toàn bằng tiếng Anh cùng các kỹ sư tại Úc và Việt Nam.',
    reqVi:
      '- Sinh viên năm cuối CNTT có nền tảng vững về JavaScript/TypeScript.\n- Đã từng xây dựng ít nhất 1 dự án Fullstack (Frontend + Backend + Database).\n- Giao tiếp tiếng Anh khá (tương đương IELTS 6.0+).',
    benVi:
      '- Trợ cấp hấp dẫn 10 – 14 triệu VND/tháng, cấp MacBook Pro làm việc.\n- Chế độ làm việc Hybrid linh hoạt, bảo hiểm sức khỏe cao cấp.\n- Tỷ lệ chuyển đổi lên nhân viên chính thức trên 85%.',
    descEn:
      '## Responsibilities\n- Join NAB StarCamp to build modern digital banking apps with React, TypeScript, Node.js, and AWS.\n- Practice Clean Architecture, automated testing, and CI/CD pipelines.',
    reqEn:
      '- Final-year CS/IT student with fullstack project experience.\n- Good English communication skills.',
    benEn:
      '- 10–14M VND monthly stipend + MacBook Pro provided.\n- Hybrid work model and high full-time conversion rate.',
  },
  {
    shortId: 'shw004',
    companyKey: 'momo-vn',
    positionSlug: 'mobile-developer',
    locationCode: 'ho-chi-minh',
    workMode: WorkMode.HYBRID,
    salaryMin: 8000000,
    salaryMax: 12000000,
    quantity: 3,
    address: 'Phú Mỹ Hưng Tower, Quận 7, TP. Hồ Chí Minh',
    skillSlugs: ['react-native', 'flutter', 'typescript'],
    titleVi: 'Thực tập sinh Mobile Developer (React Native / Flutter)',
    titleEn: 'Mobile Developer Intern (React Native / Flutter)',
    descVi:
      '## Mô tả công việc\n- Phát triển các Mini-App và tính năng thanh toán mới trên siêu ứng dụng MoMo phục vụ hơn 30 triệu người dùng.\n- Tối ưu hiệu năng animation 60fps, giảm kích thước bundle và đảm bảo trải nghiệm mượt mà trên cả iOS và Android.',
    reqVi:
      '- Có kinh nghiệm làm đồ án di động bằng React Native hoặc Flutter.\n- Hiểu về vòng đời ứng dụng mobile, REST API và quản lý state.',
    benVi:
      '- Trợ cấp 8 – 12 triệu VND/tháng + thưởng dự án.\n- Học hỏi trực tiếp quy trình vận hành siêu ứng dụng quy mô lớn nhất Việt Nam.',
    descEn:
      '## Responsibilities\n- Build Mini-Apps and payment experiences on MoMo serving 30M+ users.\n- Optimize 60fps animations and cross-platform stability.',
    reqEn: '- Experience building apps with React Native or Flutter.',
    benEn: '- 8–12M VND monthly stipend + direct mentorship from senior mobile engineers.',
  },
  {
    shortId: 'shw005',
    companyKey: 'shopee-vn',
    positionSlug: 'data-analyst',
    locationCode: 'ho-chi-minh',
    workMode: WorkMode.ONSITE,
    salaryMin: 7000000,
    salaryMax: 11000000,
    quantity: 4,
    address: 'Saigon Centre, Quận 1, TP. Hồ Chí Minh',
    skillSlugs: ['sql', 'python', 'power-bi', 'excel'],
    titleVi: 'Thực tập sinh Phân tích dữ liệu (Business Data Analyst)',
    titleEn: 'Business Intelligence / Data Analyst Intern',
    descVi:
      '## Mô tả công việc\n- Truy vấn và làm sạch dữ liệu giao dịch thương mại điện tử bằng SQL & Python.\n- Xây dựng Dashboard theo dõi GMV, tỷ lệ chuyển đổi và hiệu quả chiến dịch Sale 9.9 / 11.11 trên Power BI / Tableau.\n- Đưa ra insight thực tế hỗ trợ đội ngũ Category và Marketing tối ưu doanh số.',
    reqVi:
      '- Thành thạo SQL (JOIN, Window Functions, CTE) và Excel nâng cao.\n- Biết Python (Pandas) hoặc Power BI / Tableau là lợi thế lớn.\n- Tư duy logic sắc bén, yêu thích làm việc với số liệu.',
    benVi:
      '- Trợ cấp 7 – 11 triệu VND/tháng, pantry đồ ăn nhẹ miễn phí.\n- Tiếp cận kho dữ liệu thực tế hàng triệu giao dịch mỗi ngày.',
    descEn:
      '## Responsibilities\n- Query and clean e-commerce transaction datasets using SQL and Python.\n- Build Power BI / Tableau dashboards tracking GMV and campaign conversion.',
    reqEn: '- Proficient in SQL and Excel; Python/Power BI is a strong plus.',
    benEn: '- 7–11M VND stipend + exposure to massive real-world e-commerce datasets.',
  },
  {
    shortId: 'shw006',
    companyKey: 'nvidia-global',
    positionSlug: 'ai-ml-engineer',
    locationCode: 'ha-noi',
    workMode: WorkMode.HYBRID,
    salaryMin: 12000000,
    salaryMax: 18000000,
    quantity: 3,
    address: 'Trung tâm R&D AI, Hà Nội',
    skillSlugs: ['python', 'pytorch', 'machine-learning'],
    titleVi: 'Thực tập sinh AI / Machine Learning Engineer (LLM & Vision)',
    titleEn: 'AI / Machine Learning Research Intern (LLM & Vision)',
    descVi:
      '## Mô tả công việc\n- Tham gia nghiên cứu, fine-tune mô hình ngôn ngữ lớn (LLM) và Computer Vision trên cụm GPU NVIDIA.\n- Tối ưu hóa tốc độ suy luận (TensorRT, quantization) và xây dựng pipeline đánh giá benchmark tự động.',
    reqVi:
      '- Sinh viên giỏi ngành KHMT / AI / Toán Tin (GPA >= 3.2/4.0).\n- Thành thạo Python, PyTorch và nắm vững kiến thức Deep Learning, Transformer.\n- Có bài báo khoa học hoặc dự án AI trên GitHub là điểm cộng lớn.',
    benVi:
      '- Trợ cấp top thị trường 12 – 18 triệu VND/tháng.\n- Sử dụng hạ tầng GPU hàng đầu thế giới và mentor trực tiếp từ các chuyên gia AI toàn cầu.',
    descEn:
      '## Responsibilities\n- Research and fine-tune LLMs and Computer Vision models on NVIDIA GPU clusters.\n- Optimize inference latency and build automated evaluation benchmarks.',
    reqEn: '- Strong Python, PyTorch, and Deep Learning foundations.',
    benEn: '- 12–18M VND stipend + access to cutting-edge GPU infrastructure.',
  },
  {
    shortId: 'shw007',
    companyKey: 'samsung-srv',
    positionSlug: 'qa-tester',
    locationCode: 'ha-noi',
    workMode: WorkMode.ONSITE,
    salaryMin: 6500000,
    salaryMax: 9500000,
    quantity: 5,
    address: 'Khu đô thị Tây Hồ Tây, Hà Nội',
    skillSlugs: ['selenium', 'postman', 'sql'],
    titleVi: 'Thực tập sinh Kiểm thử phần mềm (QA / Automation Tester)',
    titleEn: 'QA / Automation Test Engineer Intern',
    descVi:
      '## Mô tả công việc\n- Đọc hiểu tài liệu đặc tả, thiết kế test plan & test case cho các ứng dụng di động và dịch vụ web của Samsung.\n- Thực hiện kiểm thử API (Postman), kiểm thử tự động (Selenium / Playwright) và quản lý bug trên Jira.',
    reqVi:
      '- Cẩn thận, tư duy phản biện tốt, nắm kiến thức cơ bản về quy trình kiểm thử phần mềm (STLC).\n- Biết viết script tự động cơ bản (Java / Python / JS) hoặc dùng Postman là lợi thế.',
    benVi:
      '- Trợ cấp 6.5 – 9.5 triệu VND/tháng, bữa trưa miễn phí tại canteen 5 sao SRV.\n- Cơ hội trở thành kỹ sư chính thức Samsung R&D Vietnam.',
    descEn:
      '## Responsibilities\n- Design test plans and execute manual & automated tests (Selenium/Postman) for Samsung software.\n- Track defects on Jira and collaborate with developers.',
    reqEn:
      '- Detail-oriented with solid QA fundamentals; scripting or Postman experience is a plus.',
    benEn: '- 6.5–9.5M VND stipend + free meals at SRV campus.',
  },
  {
    shortId: 'shw008',
    companyKey: 'microsoft-global',
    positionSlug: 'devops-engineer',
    locationCode: 'ha-noi',
    workMode: WorkMode.HYBRID,
    salaryMin: 11000000,
    salaryMax: 16000000,
    quantity: 2,
    address: 'Capital Place, Ba Đình, Hà Nội',
    skillSlugs: ['docker', 'kubernetes', 'linux', 'ci-cd'],
    titleVi: 'Thực tập sinh Cloud / DevOps Engineer (Azure & Kubernetes)',
    titleEn: 'Cloud & DevOps Engineer Intern (Azure / K8s)',
    descVi:
      '## Mô tả công việc\n- Xây dựng pipeline CI/CD tự động bằng GitHub Actions, đóng gói container với Docker và vận hành cluster Kubernetes.\n- Giám sát hệ thống bằng Prometheus/Grafana và tự động hóa hạ tầng bằng Terraform (IaC).',
    reqVi:
      '- Quen thuộc với Linux command line, mạng máy tính và Docker.\n- Có kiến thức cơ bản về Cloud (Azure/AWS/GCP) và CI/CD.',
    benVi:
      '- Trợ cấp 11 – 16 triệu VND/tháng + tài trợ thi chứng chỉ Microsoft Azure.\n- Môi trường làm việc đa quốc gia chuẩn Fortune 500.',
    descEn:
      '## Responsibilities\n- Build GitHub Actions CI/CD pipelines, containerize services with Docker, and manage Kubernetes clusters.\n- Automate infrastructure with Terraform and monitor observability metrics.',
    reqEn: '- Solid Linux, networking, and Docker fundamentals.',
    benEn: '- 11–16M VND stipend + sponsored Azure certifications.',
  },
  {
    shortId: 'shw009',
    companyKey: 'grab-global',
    positionSlug: 'ui-ux-designer',
    locationCode: 'ho-chi-minh',
    workMode: WorkMode.HYBRID,
    salaryMin: 8000000,
    salaryMax: 12000000,
    quantity: 2,
    address: 'Mapletree Business Centre, Quận 7, TP. Hồ Chí Minh',
    skillSlugs: ['figma', 'ui-ux'],
    titleVi: 'Thực tập sinh Product / UI-UX Designer (Figma)',
    titleEn: 'Product / UI-UX Designer Intern',
    descVi:
      '## Mô tả công việc\n- Phối hợp cùng Product Manager nghiên cứu hành vi người dùng GrabFood & GrabMart.\n- Thiết kế User Flow, Wireframe, Prototype tương tác trên Figma và đóng góp vào Design System dùng chung.',
    reqVi:
      '- Có portfolio thể hiện tư duy giải quyết vấn đề UX và gu thẩm mỹ UI sạch sẽ.\n- Thành thạo Figma (Auto-layout, Components, Variables).',
    benVi:
      '- Trợ cấp 8 – 12 triệu VND/tháng + voucher Grab hàng tháng.\n- Được hướng dẫn trực tiếp bởi Senior Product Designer khu vực Đông Nam Á.',
    descEn:
      '## Responsibilities\n- Conduct user research and design wireframes, interactive prototypes, and design system components in Figma.',
    reqEn: '- Strong UX/UI portfolio and proficiency in Figma.',
    benEn: '- 8–12M VND stipend + monthly Grab credits.',
  },
  {
    shortId: 'shw010',
    companyKey: 'viettel-digital',
    positionSlug: 'business-analyst',
    locationCode: 'ha-noi',
    workMode: WorkMode.ONSITE,
    salaryMin: 7000000,
    salaryMax: 10000000,
    quantity: 4,
    address: 'Tòa nhà Viettel, Cầu Giấy, Hà Nội',
    skillSlugs: ['sql', 'figma', 'agile-scrum'],
    titleVi: 'Thực tập sinh Phân tích nghiệp vụ (IT Business Analyst)',
    titleEn: 'IT Business Analyst Intern (Fintech)',
    descVi:
      '## Mô tả công việc\n- Khảo sát yêu cầu nghiệp vụ thanh toán số, viết tài liệu SRS, User Story và vẽ sơ đồ quy trình BPMN / UML.\n- Làm cầu nối giữa khối kinh doanh và đội ngũ kỹ sư phát triển trong suốt các sprint Agile.',
    reqVi:
      '- Sinh viên năm 3–4 ngành Hệ thống thông tin quản lý, CNTT hoặc Kinh tế.\n- Tư duy phân tích mạch lạc, biết vẽ wireframe hoặc viết truy vấn SQL cơ bản.',
    benVi: '- Trợ cấp 7 – 10 triệu VND/tháng, cơ hội tham gia dự án chuyển đổi số tầm cỡ quốc gia.',
    descEn:
      '## Responsibilities\n- Gather fintech product requirements, write SRS/User Stories, and draw BPMN/UML diagrams.',
    reqEn: '- MIS, CS, or Business student with structured analytical thinking.',
    benEn: '- 7–10M VND stipend + exposure to national-scale fintech products.',
  },
  {
    shortId: 'shw011',
    companyKey: 'tiki-vn',
    positionSlug: 'digital-marketing',
    locationCode: 'ho-chi-minh',
    workMode: WorkMode.HYBRID,
    salaryMin: 5500000,
    salaryMax: 8500000,
    quantity: 3,
    address: 'Viettel Complex, Quận 10, TP. Hồ Chí Minh',
    skillSlugs: ['seo', 'facebook-ads', 'google-analytics'],
    titleVi: 'Thực tập sinh Digital Marketing (Performance & SEO)',
    titleEn: 'Digital Marketing Intern (Performance & SEO)',
    descVi:
      '## Mô tả công việc\n- Hỗ trợ lập kế hoạch và tối ưu chiến dịch quảng cáo Facebook Ads, TikTok Ads, Google Ads cho các ngành hàng chủ lực.\n- Triển khai bài viết chuẩn SEO, theo dõi chỉ số CTR, CPC, ROAS trên Google Analytics.',
    reqVi:
      '- Sinh viên chuyên ngành Marketing, Truyền thông hoặc Quản trị kinh doanh.\n- Năng động, sáng tạo, có hiểu biết cơ bản về SEO / Social Media / Ads.',
    benVi: '- Trợ cấp 5.5 – 8.5 triệu VND/tháng + ngân sách thực chiến chạy chiến dịch thật.',
    descEn:
      '## Responsibilities\n- Plan and optimize Facebook, TikTok, and Google Ads campaigns; manage SEO content and GA4 reporting.',
    reqEn: '- Marketing or Business student passionate about growth & digital analytics.',
    benEn: '- 5.5–8.5M VND stipend + hands-on experience with real ad budgets.',
  },
  {
    shortId: 'shw012',
    companyKey: 'techcombank',
    positionSlug: 'accounting-finance',
    locationCode: 'ha-noi',
    workMode: WorkMode.ONSITE,
    salaryMin: 6000000,
    salaryMax: 9000000,
    quantity: 4,
    address: 'Số 6 Quang Trung, Hoàn Kiếm, Hà Nội',
    skillSlugs: ['excel', 'sql'],
    titleVi: 'Thực tập sinh Kế toán - Phân tích Tài chính Doanh nghiệp',
    titleEn: 'Corporate Finance & Accounting Intern',
    descVi:
      '## Mô tả công việc\n- Hỗ trợ đối chiếu chứng từ, tổng hợp báo cáo tài chính định kỳ và phân tích dòng tiền doanh nghiệp.\n- Kiểm tra hồ sơ thuế GTGT, hạch toán công nợ và xây dựng mô hình dự báo tài chính bằng Excel nâng cao.',
    reqVi:
      '- Sinh viên năm cuối chuyên ngành Kế toán, Kiểm toán hoặc Tài chính - Ngân hàng (GPA >= 3.0).\n- Thành thạo Microsoft Excel (Pivot Table, VLOOKUP/XLOOKUP), cẩn thận với số liệu.',
    benVi:
      '- Trợ cấp 6 – 9 triệu VND/tháng, chứng nhận thực tập uy tín từ Techcombank.\n- Ưu tiên xét tuyển vào chương trình Future Gen Bankers.',
    descEn:
      '## Responsibilities\n- Support financial reporting reconciliation, cashflow analysis, and corporate accounting models in Excel.',
    reqEn: '- Final-year Accounting/Finance student with strong Excel proficiency.',
    benEn: '- 6–9M VND stipend + fast-track to Techcombank Future Gen Bankers.',
  },
  {
    shortId: 'shw013',
    companyKey: 'bosch-bgsv',
    positionSlug: 'human-resources',
    locationCode: 'ho-chi-minh',
    workMode: WorkMode.HYBRID,
    salaryMin: 6000000,
    salaryMax: 8500000,
    quantity: 2,
    address: 'Etown 2, Tân Bình, TP. Hồ Chí Minh',
    skillSlugs: ['excel'],
    titleVi: 'Thực tập sinh Tuyển dụng & Nhân sự (Talent Acquisition Intern)',
    titleEn: 'HR & Talent Acquisition Intern',
    descVi:
      '## Mô tả công việc\n- Hỗ trợ đăng tin tuyển dụng, sàng lọc hồ sơ ứng viên khối kỹ thuật và điều phối lịch phỏng vấn.\n- Tham gia tổ chức các sự kiện Employer Branding tại các trường Đại học và hỗ trợ quy trình Onboarding nhân viên mới.',
    reqVi:
      '- Sinh viên ngành Quản trị nhân lực, Kinh tế hoặc Ngoại ngữ.\n- Giao tiếp khéo léo, tiếng Anh đọc viết tốt, thành thạo tin học văn phòng.',
    benVi: '- Trợ cấp 6 – 8.5 triệu VND/tháng, môi trường chuẩn tập đoàn Đức cực kỳ chuyên nghiệp.',
    descEn:
      '## Responsibilities\n- Support tech talent sourcing, interview coordination, university branding events, and onboarding.',
    reqEn: '- HR or Business student with strong English and communication skills.',
    benEn: '- 6–8.5M VND stipend in a multinational German engineering environment.',
  },
  {
    shortId: 'shw014',
    companyKey: 'shopee-vn',
    positionSlug: 'sales-business-dev',
    locationCode: 'ha-noi',
    workMode: WorkMode.ONSITE,
    salaryMin: 6000000,
    salaryMax: 9500000,
    quantity: 5,
    address: 'Capital Place, Ba Đình, Hà Nội',
    skillSlugs: ['excel'],
    titleVi: 'Thực tập sinh Phát triển Kinh doanh (Business Development Intern)',
    titleEn: 'Business Development Intern (E-Commerce)',
    descVi:
      '## Mô tả công việc\n- Tìm kiếm, tư vấn và đồng hành cùng các thương hiệu / nhà bán hàng mới mở gian hàng Shopee Mall.\n- Phân tích hiệu suất bán hàng, đề xuất gói khuyến mãi giúp đối tác tăng trưởng doanh thu bền vững.',
    reqVi:
      '- Năng động, tự tin giao tiếp và yêu thích lĩnh vực thương mại điện tử.\n- Có kỹ năng đàm phán, thuyết trình và xử lý số liệu Excel tốt.',
    benVi:
      '- Trợ cấp 6 – 9.5 triệu VND/tháng + thưởng KPI theo kết quả đối tác.\n- Lộ trình thăng tiến rõ ràng lên Account Manager.',
    descEn:
      '## Responsibilities\n- Onboard and consult Shopee Mall brands, analyze seller performance, and drive GMV growth.',
    reqEn: '- Proactive communicator with strong Excel and negotiation skills.',
    benEn: '- 6–9.5M VND stipend + KPI incentives.',
  },
  {
    shortId: 'shw015',
    companyKey: 'google-global',
    positionSlug: 'backend-developer',
    locationCode: 'ho-chi-minh',
    workMode: WorkMode.REMOTE,
    salaryMin: 14000000,
    salaryMax: 20000000,
    quantity: 2,
    address: 'Làm việc từ xa (Remote APAC)',
    skillSlugs: ['python', 'golang', 'docker', 'sql'],
    titleVi: 'Software Engineering Intern (Cloud & Distributed Systems)',
    titleEn: 'Software Engineering Intern (Cloud & Distributed Systems)',
    descVi:
      '## Mô tả công việc\n- Tham gia thiết kế và tối ưu dịch vụ phân tán quy mô lớn bằng Go / Python / C++.\n- Viết code sạch, thiết kế tài liệu kỹ thuật (Design Doc) và kiểm thử hiệu năng hệ thống.',
    reqVi:
      '- Nền tảng xuất sắc về Cấu trúc dữ liệu, Giải thuật và Hệ điều hành.\n- Thành thạo ít nhất 1 ngôn ngữ: Python, Go, Java hoặc C++.\n- Giao tiếp tiếng Anh lưu loát.',
    benVi:
      '- Mức trợ cấp cạnh tranh toàn cầu 14 – 20 triệu VND/tháng, làm việc linh hoạt từ xa.\n- Cơ hội phỏng vấn return offer vào đội ngũ kỹ sư Google APAC.',
    descEn:
      '## Responsibilities\n- Design and optimize large-scale distributed services in Go/Python, author design docs, and write automated tests.',
    reqEn: '- Strong algorithms & data structures; fluent English.',
    benEn: '- 14–20M VND stipend + APAC return offer pathway.',
  },
  {
    shortId: 'shw016',
    companyKey: 'fpt-software',
    positionSlug: 'frontend-developer',
    locationCode: 'da-nang',
    workMode: WorkMode.ONSITE,
    salaryMin: 5000000,
    salaryMax: 8000000,
    quantity: 6,
    address: 'FPT Complex, Ngũ Hành Sơn, Đà Nẵng',
    skillSlugs: ['react', 'angular', 'typescript'],
    titleVi: 'Thực tập sinh Frontend (React / Angular) — Đà Nẵng',
    titleEn: 'Frontend Developer Intern (React / Angular) — Da Nang',
    descVi:
      '## Mô tả công việc\n- Phát triển ứng dụng web doanh nghiệp bằng React hoặc Angular và TypeScript tại FPT Complex Đà Nẵng.\n- Tích hợp REST API, tối ưu responsive trên đa thiết bị và tham gia sprint review hàng tuần.',
    reqVi:
      '- Sinh viên CNTT tại Đà Nẵng và khu vực miền Trung.\n- Có kiến thức nền về JavaScript/TypeScript và React hoặc Angular.',
    benVi: '- Trợ cấp 5 – 8 triệu VND/tháng + môi trường khuôn viên xanh FPT Complex Đà Nẵng.',
    descEn:
      '## Responsibilities\n- Build enterprise web applications with React/Angular and TypeScript at FPT Complex Da Nang.',
    reqEn: '- CS/IT student with solid JS/TS and React or Angular basics.',
    benEn: '- 5–8M VND stipend at FPT Complex Da Nang.',
  },
];

function logoUrlFor(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

async function main(): Promise<void> {
  await dataSource.initialize();
  try {
    const passwords = new PasswordService();
    const passwordHash = await passwords.hash('Showcase@2026');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 75 * 24 * 60 * 60 * 1000);

    const [industries, locations, positions, skills] = await Promise.all([
      dataSource.getRepository(Industry).find(),
      dataSource.getRepository(Location).find(),
      dataSource.getRepository(Position).find(),
      dataSource.getRepository(Skill).find(),
    ]);

    const industryBySlug = new Map(industries.map((i) => [i.slug, i]));
    const locationByCode = new Map(locations.map((l) => [l.code, l]));
    const positionBySlug = new Map(positions.map((p) => [p.slug, p]));
    const skillBySlug = new Map(skills.map((s) => [s.slug, s]));
    const fallbackIndustry = industries[0];
    const fallbackLocation = locations[0];

    const companyMap = new Map<string, Company>();
    let createdCompanies = 0;
    let updatedCompanies = 0;
    let createdJobs = 0;
    let updatedJobs = 0;

    await dataSource.transaction(async (manager) => {
      const userRepo = manager.getRepository(User);
      const compRepo = manager.getRepository(Company);
      const compTransRepo = manager.getRepository(CompanyTranslation);
      const jobRepo = manager.getRepository(Job);
      const jobTransRepo = manager.getRepository(JobTranslation);
      const jobSkillRepo = manager.getRepository(JobSkill);

      // 1. Upsert Showcase Companies
      for (const c of SHOWCASE_COMPANIES) {
        let owner = await userRepo.findOneBy({ email: c.email });
        if (!owner) {
          owner = await userRepo.save(
            userRepo.create({
              email: c.email,
              passwordHash,
              name: `HR ${c.nameEn}`,
              role: Role.RECRUITER,
              status: UserStatus.ACTIVE,
            }),
          );
        }

        const ind = industryBySlug.get(c.industrySlug) ?? fallbackIndustry;
        const loc = locationByCode.get(c.locationCode) ?? fallbackLocation;
        const logoUrl = logoUrlFor(c.domain);

        let company = await compRepo.findOneBy({ ownerId: owner.id });
        if (!company) {
          company = await compRepo.save(
            compRepo.create({
              ownerId: owner.id,
              status: CompanyStatus.APPROVED,
              logoUrl,
              website: c.website,
              size: c.size,
              industryId: ind?.id ?? null,
              locationId: loc?.id ?? null,
              address: c.address,
              approvedAt: now,
            }),
          );
          createdCompanies += 1;
        } else {
          company.status = CompanyStatus.APPROVED;
          company.logoUrl = logoUrl;
          company.website = c.website;
          company.size = c.size;
          company.industryId = ind?.id ?? company.industryId;
          company.locationId = loc?.id ?? company.locationId;
          company.address = c.address;
          company = await compRepo.save(company);
          updatedCompanies += 1;
        }

        // Token của nhà tuyển dụng lấy companyId từ users.company_id; thiếu là mọi API /recruiter trả 403.
        if (owner.companyId !== company.id) {
          owner.companyId = company.id;
          await userRepo.save(owner);
        }

        for (const [locale, name, rawSlug, desc] of [
          ['vi', c.nameVi, c.slugVi, c.descVi],
          ['en', c.nameEn, c.slugEn, c.descEn],
        ] as const) {
          const existingT = await compTransRepo.findOneBy({ companyId: company.id, locale });
          const searchText = normalizeSearchText(`${name} ${desc}`);
          if (!existingT) {
            const clash = await compTransRepo.findOneBy({ locale, slug: rawSlug });
            const slug = clash ? `${rawSlug}-${company.id.slice(0, 6)}` : rawSlug;
            await compTransRepo.save(
              compTransRepo.create({
                companyId: company.id,
                locale,
                name,
                slug,
                description: desc,
                searchText,
              }),
            );
          } else {
            existingT.name = name;
            existingT.description = desc;
            existingT.searchText = searchText;
            await compTransRepo.save(existingT);
          }
        }

        companyMap.set(c.key, company);
      }

      // 2. Upsert Showcase Jobs
      for (const j of SHOWCASE_JOBS) {
        const company = companyMap.get(j.companyKey);
        if (!company) continue;
        const loc = locationByCode.get(j.locationCode) ?? fallbackLocation;
        const pos = positionBySlug.get(j.positionSlug) ?? null;

        let job = await jobRepo.findOneBy({ shortId: j.shortId });
        if (!job) {
          job = await jobRepo.save(
            jobRepo.create({
              shortId: j.shortId,
              companyId: company.id,
              status: JobStatus.PUBLISHED,
              isHidden: false,
              workMode: j.workMode,
              isPaid: true,
              salaryMin: j.salaryMin,
              salaryMax: j.salaryMax,
              currency: 'VND',
              locationId: loc?.id ?? null,
              positionId: pos?.id ?? null,
              address: j.address,
              quantity: j.quantity,
              publishedAt: now,
              expiresAt,
            }),
          );
          createdJobs += 1;
        } else {
          job.status = JobStatus.PUBLISHED;
          job.isHidden = false;
          job.workMode = j.workMode;
          job.isPaid = true;
          job.salaryMin = j.salaryMin;
          job.salaryMax = j.salaryMax;
          job.locationId = loc?.id ?? job.locationId;
          job.positionId = pos?.id ?? job.positionId;
          job.address = j.address;
          job.quantity = j.quantity;
          job.expiresAt = expiresAt;
          job = await jobRepo.save(job);
          updatedJobs += 1;
        }

        const slugVi = `${normalizeSearchText(j.titleVi)
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 60)}-${j.shortId}`;
        const slugEn = `${normalizeSearchText(j.titleEn)
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 60)}-${j.shortId}`;

        for (const [locale, title, slug, desc, req, ben] of [
          ['vi', j.titleVi, slugVi, j.descVi, j.reqVi, j.benVi],
          ['en', j.titleEn, slugEn, j.descEn, j.reqEn, j.benEn],
        ] as const) {
          const existingT = await jobTransRepo.findOneBy({ jobId: job.id, locale });
          const searchText = normalizeSearchText(`${title} ${desc} ${req}`);
          if (!existingT) {
            await jobTransRepo.save(
              jobTransRepo.create({
                jobId: job.id,
                locale,
                title,
                slug,
                description: desc,
                requirements: req,
                benefits: ben,
                searchText,
              }),
            );
          } else {
            existingT.title = title;
            existingT.description = desc;
            existingT.requirements = req;
            existingT.benefits = ben;
            existingT.searchText = searchText;
            await jobTransRepo.save(existingT);
          }
        }

        // Link skills idempotently
        const existingSkills = await jobSkillRepo.findBy({ jobId: job.id });
        const existingSkillIds = new Set(existingSkills.map((x) => x.skillId));
        for (let idx = 0; idx < j.skillSlugs.length; idx += 1) {
          const sk = skillBySlug.get(j.skillSlugs[idx] ?? '');
          if (!sk || existingSkillIds.has(sk.id)) continue;
          await jobSkillRepo.save(
            jobSkillRepo.create({
              jobId: job.id,
              skillId: sk.id,
              isRequired: idx < 2,
            }),
          );
        }
      }
    });

    console.log(
      `Showcase seed complete: ${createdCompanies} created / ${updatedCompanies} updated companies, ` +
        `${createdJobs} created / ${updatedJobs} updated jobs.`,
    );
  } finally {
    await dataSource.destroy();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
