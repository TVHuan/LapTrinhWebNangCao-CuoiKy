import { z } from 'zod';
import { CvCanvasBlockType, CvDocumentMode } from '../enums/enums';
import { DEFAULT_LOCALE, LOCALES } from '../enums/locale';

const hexColorSchema = z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);

export const CV_SECTION_KEYS = [
  'summary',
  'education',
  'experience',
  'projects',
  'skills',
  'activities',
  'certificates',
] as const;

export const cvSectionKeySchema = z.enum(CV_SECTION_KEYS);

export const cvThemeSchema = z.object({
  primaryColor: hexColorSchema.default('#047857'),
  fontFamily: z.enum(['sans', 'serif', 'mono']).default('sans'),
  fontSize: z.enum(['sm', 'md', 'lg']).default('md'),
  lineHeight: z.number().min(1.1).max(2).default(1.45),
});

export const cvPersonalInfoSchema = z.object({
  fullName: z.string().trim().max(120).default(''),
  roleTitle: z.string().trim().max(140).default(''),
  email: z.string().trim().max(255).default(''),
  phone: z.string().trim().max(40).default(''),
  location: z.string().trim().max(160).default(''),
  website: z.string().trim().max(300).default(''),
  dob: z.string().trim().max(40).default(''),
  avatarUrl: z.string().trim().max(500).default(''),
  summary: z.string().trim().max(2000).default(''),
});

export const cvEducationEntrySchema = z.object({
  id: z.string().min(1).max(64),
  school: z.string().trim().max(200).default(''),
  major: z.string().trim().max(200).default(''),
  period: z.string().trim().max(80).default(''),
  gpa: z.string().trim().max(40).default(''),
  details: z.string().trim().max(1000).default(''),
});

export const cvExperienceEntrySchema = z.object({
  id: z.string().min(1).max(64),
  company: z.string().trim().max(200).default(''),
  position: z.string().trim().max(200).default(''),
  period: z.string().trim().max(80).default(''),
  description: z.string().trim().max(2000).default(''),
});

export const cvProjectEntrySchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().max(200).default(''),
  role: z.string().trim().max(140).default(''),
  period: z.string().trim().max(80).default(''),
  techStack: z.string().trim().max(300).default(''),
  link: z.string().trim().max(300).default(''),
  description: z.string().trim().max(2000).default(''),
});

export const cvSkillEntrySchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().max(100).default(''),
  level: z.number().int().min(1).max(5).default(3),
});

export const cvExtraEntrySchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().trim().max(200).default(''),
  subtitle: z.string().trim().max(200).default(''),
  period: z.string().trim().max(80).default(''),
  description: z.string().trim().max(1500).default(''),
});

export const cvStructuredContentSchema = z.object({
  personal: cvPersonalInfoSchema,
  education: z.array(cvEducationEntrySchema).max(20).default([]),
  experience: z.array(cvExperienceEntrySchema).max(20).default([]),
  projects: z.array(cvProjectEntrySchema).max(20).default([]),
  skills: z.array(cvSkillEntrySchema).max(40).default([]),
  activities: z.array(cvExtraEntrySchema).max(20).default([]),
  certificates: z.array(cvExtraEntrySchema).max(20).default([]),
  sectionOrder: z
    .array(cvSectionKeySchema)
    .max(CV_SECTION_KEYS.length)
    .default([...CV_SECTION_KEYS]),
  hiddenSections: z.array(cvSectionKeySchema).max(CV_SECTION_KEYS.length).default([]),
});

export const cvCanvasBlockStyleSchema = z.object({
  backgroundColor: z.string().trim().max(40).optional(),
  textColor: z.string().trim().max(40).optional(),
  borderColor: z.string().trim().max(40).optional(),
  borderRadius: z.number().min(0).max(999).optional(),
  fontSize: z.number().min(8).max(72).optional(),
  fontWeight: z.enum(['normal', 'medium', 'semibold', 'bold']).optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  padding: z.number().min(0).max(80).optional(),
});

export const cvCanvasBlockSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.enum(Object.values(CvCanvasBlockType) as [CvCanvasBlockType, ...CvCanvasBlockType[]]),
  x: z.number().min(0).max(1200),
  y: z.number().min(0).max(2400),
  w: z.number().min(20).max(1200),
  h: z.number().min(8).max(2000),
  zIndex: z.number().int().min(0).max(100),
  title: z.string().trim().max(200).optional(),
  text: z.string().trim().max(4000).optional(),
  items: z.array(z.string().trim().max(300)).max(30).optional(),
  imageUrl: z.string().trim().max(600_000).optional(),
  style: cvCanvasBlockStyleSchema.default({}),
});

export const createCvDocumentSchema = z.object({
  title: z.string().trim().min(1).max(160),
  mode: z
    .enum(Object.values(CvDocumentMode) as [CvDocumentMode, ...CvDocumentMode[]])
    .default(CvDocumentMode.TEMPLATE),
  templateKey: z.string().trim().min(1).max(80).default('modern-emerald'),
  locale: z.enum(LOCALES).default(DEFAULT_LOCALE),
  theme: cvThemeSchema.optional(),
  content: cvStructuredContentSchema.optional(),
  canvasBlocks: z.array(cvCanvasBlockSchema).max(60).optional(),
});

export type CreateCvDocumentInput = z.infer<typeof createCvDocumentSchema>;

export const updateCvDocumentSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  mode: z.enum(Object.values(CvDocumentMode) as [CvDocumentMode, ...CvDocumentMode[]]).optional(),
  templateKey: z.string().trim().min(1).max(80).optional(),
  locale: z.enum(LOCALES).optional(),
  theme: cvThemeSchema.optional(),
  content: cvStructuredContentSchema.optional(),
  canvasBlocks: z.array(cvCanvasBlockSchema).max(60).optional(),
});

export type UpdateCvDocumentInput = z.infer<typeof updateCvDocumentSchema>;
