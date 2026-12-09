import { Injectable, Logger } from '@nestjs/common';
import { performance } from 'node:perf_hooks';
import {
  llmCvReviewOutputSchema,
  llmJobMatchOutputSchema,
  type AiConnectionTestResult,
  type AiProvider,
  type CvReviewResult,
  type JobMatchEvaluationResult,
  type LlmCvReviewOutput,
  type LlmJobMatchOutput,
  type Locale,
} from '@ltwnc/shared';
import type { CatalogPositionRef, JobMatchContext } from '../engines/deterministic-ats.engine';

export interface ActiveLlmCredential {
  provider: AiProvider;
  modelName: string;
  apiKey: string;
}

interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  error?: { message?: string };
}

interface OpenAiResponse {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
}

interface ClaudeResponse {
  content?: Array<{ type?: string; text?: string }>;
  error?: { message?: string };
}

function stripJsonFence(raw: string): string {
  return raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

@Injectable()
export class MultiLlmProvider {
  private readonly logger = new Logger(MultiLlmProvider.name);

  private async invokeProviderText(
    cred: ActiveLlmCredential,
    prompt: string,
    timeoutMs = 18_000,
  ): Promise<{ ok: true; text: string } | { ok: false; status?: number; message: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      if (cred.provider === 'GEMINI') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cred.modelName)}:generateContent?key=${encodeURIComponent(cred.apiKey)}`;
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
        const data = (await res.json().catch(() => null)) as GeminiResponse | null;
        if (!res.ok) {
          return {
            ok: false,
            status: res.status,
            message: data?.error?.message ?? `HTTP ${res.status}`,
          };
        }
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        return text ? { ok: true, text } : { ok: false, message: 'Empty Gemini response' };
      }

      if (cred.provider === 'OPENAI') {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cred.apiKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: cred.modelName,
            temperature: 0.1,
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content: 'You are a strict ATS and career evaluator. Return ONLY valid JSON.',
              },
              { role: 'user', content: prompt },
            ],
          }),
        });
        const data = (await res.json().catch(() => null)) as OpenAiResponse | null;
        if (!res.ok) {
          return {
            ok: false,
            status: res.status,
            message: data?.error?.message ?? `HTTP ${res.status}`,
          };
        }
        const text = data?.choices?.[0]?.message?.content;
        return text ? { ok: true, text } : { ok: false, message: 'Empty OpenAI response' };
      }

      // ANTHROPIC CLAUDE
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cred.apiKey,
          'anthropic-version': '2023-06-01',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: cred.modelName,
          // Model Claude hiện hành luôn suy nghĩ và từ chối `temperature` (400): chấm điểm ATS
          // không cần suy nghĩ sâu nên đặt effort thấp, chừa đủ token cho cả phần JSON trả về.
          max_tokens: 8000,
          output_config: { effort: 'low' },
          system:
            'You are a strict ATS and career evaluator. Return ONLY raw valid JSON without markdown.',
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const data = (await res.json().catch(() => null)) as ClaudeResponse | null;
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          message: data?.error?.message ?? `HTTP ${res.status}`,
        };
      }
      const text = data?.content?.find((c) => c.type === 'text')?.text;
      return text ? { ok: true, text } : { ok: false, message: 'Empty Claude response' };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Network error',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async testConnection(cred: ActiveLlmCredential): Promise<AiConnectionTestResult> {
    const t0 = performance.now();
    const res = await this.invokeProviderText(
      cred,
      'Return strictly this JSON object: {"status":"ok"}',
      12_000,
    );
    const latencyMs = Math.round(performance.now() - t0);
    if (!res.ok) {
      return {
        provider: cred.provider,
        modelName: cred.modelName,
        ok: false,
        latencyMs,
        message: res.message,
      };
    }
    return {
      provider: cred.provider,
      modelName: cred.modelName,
      ok: true,
      latencyMs,
      message: `Connected successfully (${latencyMs} ms)`,
    };
  }

  async reviewCvWithFailover(
    creds: ActiveLlmCredential[],
    cvText: string,
    baseline: CvReviewResult,
    positions: CatalogPositionRef[],
    locale: Locale,
  ): Promise<{ output: LlmCvReviewOutput; provider: AiProvider; modelName: string } | null> {
    if (!creds.length) return null;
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
1. ONLY cite skills, projects, or achievements that ACTUALLY appear in CV_TEXT. NEVER invent skills or metrics.
2. For "suggestedPositions", ONLY select "positionId" values from ALLOWED_POSITIONS. Never invent an ID.
3. Keep scores calibrated with Layer-1 ATS baseline (ATS: ${baseline.atsScore}/100, Overall: ${baseline.overallScore}/100).

ALLOWED_POSITIONS:
${positionsCatalog}

CV_TEXT:
"""
${cvText.slice(0, 9000)}
"""

Return ONLY valid JSON:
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

    for (const cred of creds) {
      const res = await this.invokeProviderText(cred, prompt);
      if (!res.ok) {
        this.logger.warn(
          `${cred.provider} (${cred.modelName}) CV review failed: ${res.message}. Trying next enabled provider.`,
        );
        continue;
      }
      try {
        const parsedJson: unknown = JSON.parse(stripJsonFence(res.text));
        const validated = llmCvReviewOutputSchema.safeParse(parsedJson);
        if (validated.success) {
          return { output: validated.data, provider: cred.provider, modelName: cred.modelName };
        }
        this.logger.warn(`${cred.provider} CV review output failed Zod schema; trying next.`);
      } catch {
        this.logger.warn(`${cred.provider} returned non-JSON CV review; trying next.`);
      }
    }
    return null;
  }

  async evaluateJobMatchWithFailover(
    creds: ActiveLlmCredential[],
    cvText: string,
    job: JobMatchContext,
    baseline: JobMatchEvaluationResult,
    locale: Locale,
  ): Promise<{ output: LlmJobMatchOutput; provider: AiProvider; modelName: string } | null> {
    if (!creds.length) return null;
    const langInstruction =
      locale === 'vi'
        ? 'Trả lời hoàn toàn bằng Tiếng Việt ngắn gọn, rõ ràng, thực tế.'
        : 'Respond strictly in concise, actionable English.';

    const prompt = `You are a strict, multi-industry recruiter evaluating how well a candidate's CV matches a Job Description.
${langInstruction}

STRICT ANTI-HALLUCINATION RULES:
1. Evaluate ONLY against evidence present in CV_TEXT. Never assume unstated skills.
2. If the CV is from a completely different field than the JD, semanticScore MUST be <= 35.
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

Return ONLY valid JSON:
{
  "semanticScore": 0-100,
  "summary": "2-3 concise sentences explaining the match",
  "strengths": ["up to 5 matched strengths from CV"],
  "gaps": ["up to 5 real gaps vs JD"],
  "recommendations": ["up to 4 actionable tips before applying"]
}`;

    for (const cred of creds) {
      const res = await this.invokeProviderText(cred, prompt);
      if (!res.ok) {
        this.logger.warn(
          `${cred.provider} (${cred.modelName}) job match failed: ${res.message}. Trying next enabled provider.`,
        );
        continue;
      }
      try {
        const parsedJson: unknown = JSON.parse(stripJsonFence(res.text));
        const validated = llmJobMatchOutputSchema.safeParse(parsedJson);
        if (validated.success) {
          return { output: validated.data, provider: cred.provider, modelName: cred.modelName };
        }
        this.logger.warn(`${cred.provider} job match output failed Zod schema; trying next.`);
      } catch {
        this.logger.warn(`${cred.provider} returned non-JSON job match; trying next.`);
      }
    }
    return null;
  }
}
