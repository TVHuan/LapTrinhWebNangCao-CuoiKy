import { z } from 'zod';
export const revalidateSchema = z
  .object({
    tags: z
      .array(
        z
          .string()
          .regex(
            /^(catalogs|jobs:list|companies:list|sitemap|job:[0-9a-f-]{36}|company:[0-9a-f-]{36})$/,
          ),
      )
      .min(1)
      .max(100),
  })
  .strict();
