import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import {
  llmCvReviewOutputSchema,
  llmJobMatchOutputSchema,
  type CvReviewResult,
  type JobMatchEvaluationResult,
  type LlmCvReviewOutput,
  type LlmJobMatchOutput,
  type Locale,
} from '@ltwnc/shared';
import { aiConfig } from '../../../config/ai.config';
import type { CatalogPositionRef, JobMatchContext } from '../engines/deterministic-ats.engine';

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

@Injectable()
export class GeminiLlmProvider {
  private readonly logger = new Logger(GeminiLlmProvider.name);

  constructor(
    @Optional()
    @Inject(aiConfig.KEY)
    private readonly config?: ConfigType<typeof aiConfig>,
  ) {}

  get apiKey(): string | undefined {
    return this.config?.geminiApiKey ?? process.env.GEMINI_API_KEY?.trim() ?? undefined;
  }

  get model(): string {
    return this.config?.geminiModel ?? process.env.GEMINI_MODEL?.trim() ?? 'gemini-2.5-flash';
  }

  isEnabled(): boolean {
    return Boolean(this.apiKey);
  }

  private async callJson(prompt: string): Promise<unknown> {
    const key = this.apiKey;
    if (!key) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18_000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      });
      if (!res.ok) {
        this.logger.warn(`Gemini API returned HTTP ${res.status}; falling back to ATS Engine.`);
        return null;
      }
      const data = (await res.json()) as GeminiApiResponse;
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) return null;
      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      return JSON.parse(cleaned) as unknown;
    } catch (err) {
      this.logger.warn(
        `Gemini call failed (${err instanceof Error ? err.message : 'unknown'}); falling back to ATS Engine.`,
      );
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async reviewCv(
    cvText: string,
    baseline: CvReviewResult,
    positions: CatalogPositionRef[],
    locale: Locale,
  ): Promise<LlmCvReviewOutput | null> {
    if (!this.isEnabled()) return null;
    const langInstruction =
      locale === 'vi'
        ? 'Trả lời hoàn toàn bằng Tiếng Việt tự nhiên, ngắn gọn, chuyên nghiệp.'
        : 'Respond strictly in clear, concise English.';

    const positionsCatalog = positions
      .map((p) => `- id: "${p.id}" | vi: "${p.nameVi}" | en: "${p.nameEn}"`)
      .join('\n');

    const prompt = `You are a strict, multi-industry ATS & Career Coach evaluating a candidate's CV.
${langInstruction}

STRICT ANTI-HALLUCINATION RULES:
1. ONLY cite skills, projects, or achievements that ACTUALLY appear in the CV text below. NEVER invent skills or metrics.
2. For "suggestedPositions", ONLY select "positionId" values from the ALLOWED_POSITIONS list below. Never invent an ID.
3. Keep scores calibrated with the Layer-1 Deterministic ATS baseline (ATS: ${baseline.atsScore}/100, Overall baseline: ${baseline.overallScore}/100). If the CV is sparse or weak, score honestly low.

ALLOWED_POSITIONS:
${positionsCatalog}

CV_TEXT:
"""
${cvText.slice(0, 9000)}
"""

Return ONLY valid JSON matching this exact structure:
{
  "semanticScore": 0-100,
  "contentScore": 0-100,
  "readabilityScore": 0-100,
  "summary": "2-3 concise sentences",
  "strengths": ["1-5 bullet points grounded in CV"],
  "weaknesses": ["0-5 bullet points"],
  "suggestions": [
    { "section": "string", "issue": "string", "recommendation": "string", "priority": "HIGH|MEDIUM|LOW" }
  ],
  "suggestedPositions": [
    { "positionId": "exact uuid from ALLOWED_POSITIONS", "fitScore": 0-100, "reason": "grounded reason" }
  ]
}`;

    const raw = await this.callJson(prompt);
    if (!raw) return null;
    const parsed = llmCvReviewOutputSchema.safeParse(raw);
    if (!parsed.success) {
      this.logger.warn(`Gemini CV review output failed Zod validation; falling back.`);
      return null;
    }
    return parsed.data;
  }

  async evaluateJobMatch(
    cvText: string,
    job: JobMatchContext,
    baseline: JobMatchEvaluationResult,
    locale: Locale,
  ): Promise<LlmJobMatchOutput | null> {
    if (!this.isEnabled()) return null;
    const langInstruction =
      locale === 'vi'
        ? 'Trả lời hoàn toàn bằng Tiếng Việt ngắn gọn, rõ ràng, thực tế.'
        : 'Respond strictly in concise, actionable English.';

    const prompt = `You are a strict, multi-industry technical & HR recruiter evaluating how well a candidate's CV matches a specific Job Description.
${langInstruction}

STRICT ANTI-HALLUCINATION RULES:
1. Evaluate ONLY against evidence present in CV_TEXT. Never assume unstated skills.
2. Be honest across domains: if the CV is from a completely different field than the JD, semanticScore MUST be <= 35.
3. Layer-1 Rule Engine baseline: ruleScore=${baseline.ruleScore}/100, matchedSkills=[${baseline.matchedSkills.join(', ')}], missingSkills=[${baseline.missingSkills.join(', ')}].

JOB_DESCRIPTION:
Title: ${job.jobTitle}
Required Skills: ${job.requiredSkills.join(', ') || 'Not specified'}
Preferred Skills: ${job.preferredSkills.join(', ') || 'None'}
Description: ${job.description.slice(0, 2500)}
Requirements: ${job.requirements.slice(0, 2500)}

CV_TEXT:
"""
${cvText.slice(0, 7500)}
"""

Return ONLY valid JSON matching this exact structure:
{
  "semanticScore": 0-100,
  "summary": "2-3 concise sentences explaining the match",
  "strengths": ["up to 5 matched strengths from CV"],
  "gaps": ["up to 5 real gaps vs JD"],
  "recommendations": ["up to 4 actionable tips before applying"]
}`;

    const raw = await this.callJson(prompt);
    if (!raw) return null;
    const parsed = llmJobMatchOutputSchema.safeParse(raw);
    if (!parsed.success) {
      this.logger.warn(`Gemini Job match output failed Zod validation; falling back.`);
      return null;
    }
    return parsed.data;
  }
}
