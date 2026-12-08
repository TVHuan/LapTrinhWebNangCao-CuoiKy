import type { CvCanvasBlockType, CvDocumentMode } from '../enums/enums';
import type { Locale } from '../enums/locale';

/** Một CV của ứng viên (`/me/cvs`). Không có URL: CV riêng tư, tải qua `GET /files/cvs/:id`. */
export interface CvFile {
  id: string;
  /** Tên file lúc upload, để hiển thị và đặt tên khi tải về. */
  originalName: string;
  /** Byte. */
  size: number;
  /** CV mặc định được chọn sẵn khi nộp đơn. */
  isDefault: boolean;
  createdAt: string;
}

/** `GET /files/cvs/:id`: link tải ký sẵn, hết hạn sau 60 giây. */
export interface CvDownload {
  url: string;
  expiresAt: string;
}

export type CvFontFamily = 'sans' | 'serif' | 'mono';
export type CvFontSize = 'sm' | 'md' | 'lg';
export type CvSectionKey =
  'summary' | 'education' | 'experience' | 'projects' | 'skills' | 'activities' | 'certificates';

export interface CvTheme {
  primaryColor: string;
  fontFamily: CvFontFamily;
  fontSize: CvFontSize;
  lineHeight: number;
}

export interface CvPersonalInfo {
  fullName: string;
  roleTitle: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  dob: string;
  avatarUrl: string;
  summary: string;
}

export interface CvEducationEntry {
  id: string;
  school: string;
  major: string;
  period: string;
  gpa: string;
  details: string;
}

export interface CvExperienceEntry {
  id: string;
  company: string;
  position: string;
  period: string;
  description: string;
}

export interface CvProjectEntry {
  id: string;
  name: string;
  role: string;
  period: string;
  techStack: string;
  link: string;
  description: string;
}

export interface CvSkillEntry {
  id: string;
  name: string;
  level: number;
}

export interface CvExtraEntry {
  id: string;
  title: string;
  subtitle: string;
  period: string;
  description: string;
}

export interface CvStructuredContent {
  personal: CvPersonalInfo;
  education: CvEducationEntry[];
  experience: CvExperienceEntry[];
  projects: CvProjectEntry[];
  skills: CvSkillEntry[];
  activities: CvExtraEntry[];
  certificates: CvExtraEntry[];
  sectionOrder: CvSectionKey[];
  hiddenSections: CvSectionKey[];
}

export interface CvCanvasBlockStyle {
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  borderRadius?: number;
  fontSize?: number;
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
  align?: 'left' | 'center' | 'right';
  padding?: number;
}

export interface CvCanvasBlock {
  id: string;
  type: CvCanvasBlockType;
  /** Tọa độ & kích thước trên khổ giấy A4 chuẩn (794 x 1123 px). */
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  title?: string;
  text?: string;
  items?: string[];
  imageUrl?: string;
  style: CvCanvasBlockStyle;
}

/** Bản thiết kế CV tạo/chỉnh sửa trực tiếp trong CV Studio (`/me/cv-documents`). */
export interface CvDocument {
  id: string;
  title: string;
  mode: CvDocumentMode;
  templateKey: string;
  locale: Locale;
  theme: CvTheme;
  content: CvStructuredContent;
  canvasBlocks: CvCanvasBlock[];
  publishedCvFileId: string | null;
  publishedCvFile: CvFile | null;
  createdAt: string;
  updatedAt: string;
}
