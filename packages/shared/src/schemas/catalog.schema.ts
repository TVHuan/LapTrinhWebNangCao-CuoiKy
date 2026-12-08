import { z } from 'zod';

export const catalogKindSchema = z.enum([
  'industries',
  'skills',
  'positions',
  'locations',
  'work-modes',
]);
export const catalogInputSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(/^[a-zA-Z0-9]+(?:[-_][a-zA-Z0-9]+)*$/),
  nameVi: z.string().trim().min(1).max(100),
  nameEn: z.string().trim().min(1).max(100),
  industryId: z.uuid().nullable().optional(),
});
export type CatalogInput = z.infer<typeof catalogInputSchema>;
export const workModeCodeSchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(/^[A-Z0-9]+(?:_[A-Z0-9]+)*$/);
