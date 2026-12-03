import type {
  CandidateProfile,
  BasicProfileInput,
  EducationStepInput,
  SkillsStepInput,
  ProjectsStepInput,
} from '@ltwnc/shared';
import { z } from 'zod';
export type ProfileModel = {
  basic: BasicProfileInput;
  education: EducationStepInput;
  skills: SkillsStepInput;
  projects: ProjectsStepInput;
};
export type Step = keyof ProfileModel;
export const steps: Step[] = ['basic', 'education', 'skills', 'projects'];
export const draftKey = (id: string) => `internpath:profile:v1:${id}`;
export function initialProfile(p: CandidateProfile): ProfileModel {
  return {
    basic: p.basic ?? {
      headline: '',
      phone: null,
      dateOfBirth: null,
      locationId: null,
      about: null,
      links: [],
    },
    education: {
      items: p.education.map(({ school, major, degree, startDate, endDate, gpa }) => ({
        school,
        major,
        degree,
        startDate,
        endDate,
        gpa,
      })),
    },
    skills: { items: p.skills.map(({ skillId, level }) => ({ skillId, level })) },
    projects: {
      items: p.projects.map(({ name, role, description, techStack, url, startDate, endDate }) => ({
        name,
        role,
        description,
        techStack,
        url,
        startDate,
        endDate,
      })),
    },
  };
}
const text = z.string().nullish();
const draftSchema = z.object({
  version: z.literal(1),
  userId: z.string(),
  steps: z.object({
    basic: z
      .object({
        headline: z.string(),
        phone: text,
        dateOfBirth: text,
        locationId: text,
        about: text,
        links: z.array(z.object({ label: z.string(), url: z.string() })).max(5),
      })
      .optional(),
    education: z
      .object({
        items: z
          .array(
            z.object({
              school: z.string(),
              major: text,
              degree: text,
              startDate: z.string(),
              endDate: text,
              gpa: z.number().nullish(),
            }),
          )
          .max(10),
      })
      .optional(),
    skills: z
      .object({ items: z.array(z.object({ skillId: z.string(), level: z.number() })).max(30) })
      .optional(),
    projects: z
      .object({
        items: z
          .array(
            z.object({
              name: z.string(),
              role: text,
              description: text,
              techStack: z.array(z.string()),
              url: text,
              startDate: text,
              endDate: text,
            }),
          )
          .max(10),
      })
      .optional(),
  }),
});
export function readDraft(raw: string | null, userId: string): Partial<ProfileModel> | null {
  try {
    const result = draftSchema.safeParse(JSON.parse(raw ?? 'null'));
    return result.success && result.data.userId === userId ? result.data.steps : null;
  } catch {
    return null;
  }
}
