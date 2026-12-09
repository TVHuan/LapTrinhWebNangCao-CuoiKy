import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ErrorCode,
  type CvReviewResult,
  type EvaluateCvRequest,
  type EvaluateJobMatchRequest,
  type JobMatchEvaluationResult,
  type Locale,
  type SuggestedPositionFit,
} from '@ltwnc/shared';
import { IsNull, Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { assertPdfFile, type UploadedPdfLike } from '../../common/files/pdf-file';
import { CloudinaryService } from '../../infrastructure/cloudinary/cloudinary.service';
import { CvDocument } from '../cvs/entities/cv-document.entity';
import { CvFile } from '../cvs/entities/cv-file.entity';
import { Job } from '../jobs/entities/job.entity';
import { Position } from '../meta/entities/position.entity';
import { Skill } from '../meta/entities/skill.entity';
import { CandidateSkill } from '../profiles/entities/candidate-skill.entity';
import { AiSettingsService } from './ai-settings.service';
import {
  evaluateCvDeterministic,
  evaluateJobMatchDeterministic,
  verdictFromCvScore,
  verdictFromJobScore,
  type CatalogPositionRef,
  type CatalogSkillRef,
  type JobMatchContext,
} from './engines/deterministic-ats.engine';
import {
  extractSignalsFromCvDocument,
  extractSignalsFromRawText,
  extractTextFromPdfBuffer,
  type ExtractedCvSignals,
} from './extractors/cv-text.extractor';
import { MultiLlmProvider } from './providers/multi-llm.provider';

function clampHybridScore(ruleScore: number, llmScore: number, maxDrift = 18): number {
  const blended = Math.round(ruleScore * 0.4 + llmScore * 0.6);
  const low = Math.max(0, ruleScore - maxDrift);
  const high = Math.min(100, ruleScore + maxDrift);
  return Math.max(low, Math.min(high, blended));
}

@Injectable()
export class AiService {
  constructor(
    @InjectRepository(CvDocument) private readonly cvDocs: Repository<CvDocument>,
    @InjectRepository(CvFile) private readonly cvFiles: Repository<CvFile>,
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    @InjectRepository(Position) private readonly positions: Repository<Position>,
    @InjectRepository(Skill) private readonly skills: Repository<Skill>,
    @InjectRepository(CandidateSkill) private readonly candidateSkills: Repository<CandidateSkill>,
    private readonly cloudinary: CloudinaryService,
    private readonly aiSettings: AiSettingsService,
    private readonly multiLlm: MultiLlmProvider,
  ) {}

  private async resolveCvSignals(
    candidateId: string,
    input: { cvDocumentId?: string; cvFileId?: string; rawText?: string },
    uploadedFile?: UploadedPdfLike,
  ): Promise<ExtractedCvSignals> {
    if (uploadedFile) {
      assertPdfFile(uploadedFile);
      const text = extractTextFromPdfBuffer(uploadedFile.buffer);
      return extractSignalsFromRawText(text);
    }

    if (input.cvDocumentId) {
      const doc = await this.cvDocs.findOneBy({ id: input.cvDocumentId, candidateId });
      if (!doc) throw new AppException(ErrorCode.NOT_FOUND);
      return extractSignalsFromCvDocument(doc);
    }

    if (input.cvFileId) {
      const file = await this.cvFiles.findOneBy({
        id: input.cvFileId,
        candidateId,
        deletedAt: IsNull(),
      });
      if (!file) throw new AppException(ErrorCode.NOT_FOUND);

      // If this CvFile was published from a CvDocument, read the structured CvDocument directly for 100% fidelity!
      const linkedDoc = await this.cvDocs.findOneBy({
        publishedCvFileId: file.id,
        candidateId,
      });
      if (linkedDoc) {
        return extractSignalsFromCvDocument(linkedDoc);
      }

      // Otherwise fetch the private PDF from Cloudinary and extract its text
      try {
        const { url } = this.cloudinary.privateDownloadUrl(file.cloudinaryPublicId, 60);
        const res = await fetch(url);
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          const text = extractTextFromPdfBuffer(buf);
          if (text.length >= 20) return extractSignalsFromRawText(text);
        }
      } catch {
        // Fallback below if storage unreachable in local/offline tests
      }
      return extractSignalsFromRawText(file.originalName);
    }

    if (input.rawText) {
      return extractSignalsFromRawText(input.rawText);
    }

    throw new AppException(ErrorCode.BAD_REQUEST);
  }

  /**
   * Core pure evaluation orchestrator (also used directly by the Benchmark Suite).
   */
  async evaluateCvSignals(
    signals: ExtractedCvSignals,
    positions: CatalogPositionRef[],
    skills: CatalogSkillRef[],
    locale: Locale,
    useLlm = true,
  ): Promise<CvReviewResult> {
    const baseline = evaluateCvDeterministic(signals, positions, skills, locale);
    if (!useLlm) return baseline;

    const creds = await this.aiSettings.getActiveCredentials();
    if (!creds.length) return baseline;

    const llmRes = await this.multiLlm.reviewCvWithFailover(
      creds,
      signals.rawText,
      baseline,
      positions,
      locale,
    );
    if (!llmRes) return baseline;
    const { output: llm, provider, modelName } = llmRes;

    // Grounded DB position verification (0% hallucinated position IDs)
    const posMap = new Map(positions.map((p) => [p.id, p]));
    const verifiedPositions: SuggestedPositionFit[] = [];
    const seenPos = new Set<string>();
    for (const item of llm.suggestedPositions) {
      const dbPos = posMap.get(item.positionId);
      if (!dbPos || seenPos.has(dbPos.id)) continue;
      seenPos.add(dbPos.id);
      verifiedPositions.push({
        positionId: dbPos.id,
        positionName: locale === 'vi' ? dbPos.nameVi : dbPos.nameEn,
        positionSlug: dbPos.slug,
        fitScore: Math.max(0, Math.min(100, Math.round(item.fitScore))),
        reason: item.reason,
      });
    }

    const overallScore = clampHybridScore(baseline.overallScore, llm.semanticScore, 18);
    const contentScore = clampHybridScore(baseline.contentScore, llm.contentScore, 20);
    const readabilityScore = clampHybridScore(baseline.readabilityScore, llm.readabilityScore, 20);

    return {
      ...baseline,
      overallScore,
      contentScore,
      readabilityScore,
      verdict: verdictFromCvScore(overallScore),
      mode: 'hybrid',
      model: `${provider}:${modelName}`,
      summary: llm.summary,
      strengths: llm.strengths.length ? llm.strengths : baseline.strengths,
      weaknesses: llm.weaknesses.length ? llm.weaknesses : baseline.weaknesses,
      suggestions: llm.suggestions.length ? llm.suggestions : baseline.suggestions,
      suggestedPositions: verifiedPositions.length
        ? verifiedPositions.sort((a, b) => b.fitScore - a.fitScore)
        : baseline.suggestedPositions,
      analyzedAt: new Date().toISOString(),
    };
  }

  /**
   * Core job-match orchestrator (also used directly by the Benchmark Suite).
   */
  async evaluateJobMatchSignals(
    signals: ExtractedCvSignals,
    job: JobMatchContext,
    locale: Locale,
    useLlm = true,
  ): Promise<JobMatchEvaluationResult> {
    const baseline = evaluateJobMatchDeterministic(signals, job, locale);
    if (!useLlm) return baseline;

    const creds = await this.aiSettings.getActiveCredentials();
    if (!creds.length) return baseline;

    const llmRes = await this.multiLlm.evaluateJobMatchWithFailover(
      creds,
      signals.rawText,
      job,
      baseline,
      locale,
    );
    if (!llmRes) return baseline;
    const { output: llm, provider, modelName } = llmRes;

    const overallScore = clampHybridScore(baseline.ruleScore, llm.semanticScore, 18);
    return {
      ...baseline,
      overallScore,
      semanticScore: Math.round(llm.semanticScore),
      verdict: verdictFromJobScore(overallScore),
      mode: 'hybrid',
      model: `${provider}:${modelName}`,
      summary: llm.summary,
      strengths: llm.strengths.length ? llm.strengths : baseline.strengths,
      gaps: llm.gaps.length ? llm.gaps : baseline.gaps,
      recommendations: llm.recommendations.length ? llm.recommendations : baseline.recommendations,
      analyzedAt: new Date().toISOString(),
    };
  }

  async evaluateCv(
    candidateId: string,
    input: EvaluateCvRequest,
    locale: Locale,
  ): Promise<CvReviewResult> {
    const [signals, positionRows, skillRows] = await Promise.all([
      this.resolveCvSignals(candidateId, input),
      this.positions.find({ select: { id: true, slug: true, nameVi: true, nameEn: true } }),
      this.skills.find({ select: { id: true, slug: true, nameVi: true, nameEn: true } }),
    ]);
    return this.evaluateCvSignals(signals, positionRows, skillRows, locale, true);
  }

  async evaluateJobMatch(
    candidateId: string,
    input: EvaluateJobMatchRequest,
    locale: Locale,
    uploadedFile?: UploadedPdfLike,
  ): Promise<JobMatchEvaluationResult> {
    const job = await this.jobs.findOne({
      where: { id: input.jobId },
      relations: { translations: true, skills: { skill: true }, position: true },
    });
    if (!job) throw new AppException(ErrorCode.NOT_FOUND);

    const display = (sk: Skill) => (locale === 'vi' ? sk.nameVi : sk.nameEn);
    const jobSkills = (job.skills ?? []).flatMap((js) => (js.skill ? [js] : []));
    const ownedSkillIds = new Set(
      (
        await this.candidateSkills.find({
          select: { skillId: true },
          where: { profile: { userId: candidateId } },
        })
      ).map((cs) => cs.skillId),
    );
    const translation = job.translations?.find((t) => t.locale === locale) ?? job.translations?.[0];
    const jobContext: JobMatchContext = {
      jobId: job.id,
      jobTitle: translation?.title ?? 'Internship Position',
      description: translation?.description ?? '',
      requirements: translation?.requirements ?? '',
      requiredSkills: jobSkills.flatMap((js) =>
        js.isRequired && js.skill ? [display(js.skill)] : [],
      ),
      preferredSkills: jobSkills.flatMap((js) =>
        !js.isRequired && js.skill ? [display(js.skill)] : [],
      ),
      skillAliases: Object.fromEntries(
        jobSkills.flatMap((js) =>
          js.skill
            ? [
                [
                  display(js.skill),
                  [js.skill.nameVi, js.skill.nameEn, js.skill.slug.replace(/-/g, ' ')],
                ],
              ]
            : [],
        ),
      ),
      profileSkills: jobSkills.flatMap((js) =>
        js.skill && ownedSkillIds.has(js.skillId) ? [display(js.skill)] : [],
      ),
      positionSlug: job.position?.slug ?? null,
      positionName: job.position
        ? locale === 'vi'
          ? job.position.nameVi
          : job.position.nameEn
        : null,
    };

    const signals = await this.resolveCvSignals(candidateId, input, uploadedFile);
    return this.evaluateJobMatchSignals(signals, jobContext, locale, true);
  }
}
