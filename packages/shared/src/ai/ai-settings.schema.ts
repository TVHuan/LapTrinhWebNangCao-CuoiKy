import { z } from 'zod';

export const AI_PROVIDERS = ['GEMINI', 'OPENAI', 'CLAUDE'] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

export const aiProviderSchema = z.enum(AI_PROVIDERS);

export interface AiProviderSettingItem {
  id: string;
  provider: AiProvider;
  displayName: string;
  modelName: string;
  isEnabled: boolean;
  priority: number;
  hasApiKey: boolean;
  apiKeyMasked: string | null;
  updatedAt: string;
}

export interface AiConnectionTestResult {
  provider: AiProvider;
  modelName: string;
  ok: boolean;
  latencyMs: number;
  message: string;
}

export const updateAiProviderSettingSchema = z.object({
  modelName: z.string().trim().min(2).max(120),
  isEnabled: z.boolean(),
  priority: z.number().int().min(1).max(10),
  /**
   * Omit or leave empty string to keep the currently saved API key unchanged.
   * Set `clearApiKey: true` to remove the saved key.
   */
  apiKey: z.string().trim().max(300).optional(),
  clearApiKey: z.boolean().optional(),
});
export type UpdateAiProviderSettingInput = z.infer<typeof updateAiProviderSettingSchema>;
