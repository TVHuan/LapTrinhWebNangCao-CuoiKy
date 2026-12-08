import { z } from 'zod';

export type AiEvaluationMode = 'hybrid' | 'heuristic';
export type CvReviewVerdict = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'NEEDS_IMPROVEMENT';
export type JobMatchVerdict = 'STRONG_FIT' | 'GOOD_FIT' | 'PARTIAL_FIT' | 'LOW_FIT';
export type AiSuggestionPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface AiAtsCheckItem {
  key: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface CvReviewSuggestion {
  section: string;
  issue: string;
  recommendation: string;
  priority: AiSuggestionPriority;
}

export interface SuggestedPositionFit {
  positionId: string;
  positionName: string;
  positionSlug: string;
  fitScore: number;
  reason: string;
}

export interface CvReviewResult {
  overallScore: number;
  atsScore: number;
  contentScore: number;
  skillsScore: number;
  readabilityScore: number;
  verdict: CvReviewVerdict;
  mode: AiEvaluationMode;
  model: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: CvReviewSuggestion[];
  suggestedPositions: SuggestedPositionFit[];
  detectedSkills: string[];
  atsChecks: AiAtsCheckItem[];
  analyzedAt: string;
}

export interface JobMatchEvaluationResult {
  jobId: string;
  jobTitle: string;
  overallScore: number;
  ruleScore: number;
  semanticScore: number;
  verdict: JobMatchVerdict;
  mode: AiEvaluationMode;
  model: string;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  gaps: string[];
  recommendations: string[];
  atsChecks: AiAtsCheckItem[];
  analyzedAt: string;
}

export const evaluateCvRequestSchema = z
  .object({
    cvDocumentId: z.uuid().optional(),
    cvFileId: z.uuid().optional(),
    rawText: z.string().trim().min(30).max(20000).optional(),
  })
  .refine((v) => Boolean(v.cvDocumentId || v.cvFileId || v.rawText), {
    message: 'Cần chọn CV online, tệp CV PDF hoặc nội dung CV để phân tích.',
  });
export type EvaluateCvRequest = z.infer<typeof evaluateCvRequestSchema>;

export const evaluateJobMatchRequestSchema = z
  .object({
    jobId: z.uuid(),
    cvDocumentId: z.uuid().optional(),
    cvFileId: z.uuid().optional(),
    rawText: z.string().trim().min(30).max(20000).optional(),
  })
  .refine((v) => Boolean(v.cvDocumentId || v.cvFileId || v.rawText), {
    message: 'Cần chọn CV online, tệp CV PDF hoặc nội dung CV để đối chiếu với tin tuyển dụng.',
  });
export type EvaluateJobMatchRequest = z.infer<typeof evaluateJobMatchRequestSchema>;

/** Strict Zod schema used to validate Layer-2 LLM JSON output before merging with Layer-1 ATS Engine. */
export const llmCvReviewOutputSchema = z.object({
  semanticScore: z.number().min(0).max(100),
  contentScore: z.number().min(0).max(100),
  readabilityScore: z.number().min(0).max(100),
  summary: z.string().min(10).max(1000),
  strengths: z.array(z.string().min(3).max(300)).min(1).max(6),
  weaknesses: z.array(z.string().min(3).max(300)).max(6),
  suggestions: z
    .array(
      z.object({
        section: z.string().min(1).max(80),
        issue: z.string().min(3).max(240),
        recommendation: z.string().min(3).max(320),
        priority: z.enum(['HIGH', 'MEDIUM', 'LOW']),
      }),
    )
    .max(6),
  suggestedPositions: z
    .array(
      z.object({
        positionId: z.string().min(1),
        fitScore: z.number().min(0).max(100),
        reason: z.string().min(5).max(260),
      }),
    )
    .max(5),
});
export type LlmCvReviewOutput = z.infer<typeof llmCvReviewOutputSchema>;

export const llmJobMatchOutputSchema = z.object({
  semanticScore: z.number().min(0).max(100),
  summary: z.string().min(10).max(1000),
  strengths: z.array(z.string().min(3).max(300)).max(6),
  gaps: z.array(z.string().min(3).max(300)).max(6),
  recommendations: z.array(z.string().min(3).max(320)).max(6),
});
export type LlmJobMatchOutput = z.infer<typeof llmJobMatchOutputSchema>;
