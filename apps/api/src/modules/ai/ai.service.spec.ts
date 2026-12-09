import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CloudinaryService } from '../../infrastructure/cloudinary/cloudinary.service';
import { CvDocument } from '../cvs/entities/cv-document.entity';
import { CvFile } from '../cvs/entities/cv-file.entity';
import { Job } from '../jobs/entities/job.entity';
import { Position } from '../meta/entities/position.entity';
import { Skill } from '../meta/entities/skill.entity';
import { CandidateSkill } from '../profiles/entities/candidate-skill.entity';
import { AiService } from './ai.service';
import { AiSettingsService } from './ai-settings.service';
import {
  BENCHMARK_POSITIONS,
  BENCHMARK_SKILLS,
  CV_REVIEW_BENCHMARK_CASES,
  JOB_MATCH_BENCHMARK_CASES,
  PAIRWISE_BENCHMARK_CASES,
} from './benchmark/golden-dataset';
import { extractSignalsFromRawText } from './extractors/cv-text.extractor';
import { MultiLlmProvider } from './providers/multi-llm.provider';

describe('AiService & Multi-Industry Benchmark Guardrails', () => {
  const aiSettingsMock = {
    getActiveCredentials: jest.fn(),
  };
  const multiLlmMock = {
    reviewCvWithFailover: jest.fn(),
    evaluateJobMatchWithFailover: jest.fn(),
  };

  let service: AiService;

  beforeEach(async () => {
    jest.resetAllMocks();
    aiSettingsMock.getActiveCredentials.mockResolvedValue([]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: getRepositoryToken(CvDocument), useValue: {} },
        { provide: getRepositoryToken(CvFile), useValue: {} },
        { provide: getRepositoryToken(Job), useValue: {} },
        { provide: getRepositoryToken(Position), useValue: {} },
        { provide: getRepositoryToken(Skill), useValue: {} },
        { provide: getRepositoryToken(CandidateSkill), useValue: {} },
        { provide: CloudinaryService, useValue: {} },
        { provide: AiSettingsService, useValue: aiSettingsMock },
        { provide: MultiLlmProvider, useValue: multiLlmMock },
      ],
    }).compile();
    service = moduleRef.get(AiService);
  });

  it('đạt chuẩn Top-3 Position Recall đa lĩnh vực (>= 90%) trên bộ Golden Dataset', async () => {
    const labeled = CV_REVIEW_BENCHMARK_CASES.filter((c) => c.expectedTopPositionSlug !== null);
    let hits = 0;
    for (const tc of labeled) {
      const res = await service.evaluateCvSignals(
        extractSignalsFromRawText(tc.cvText),
        BENCHMARK_POSITIONS,
        BENCHMARK_SKILLS,
        'vi',
        false,
      );
      const top3 = res.suggestedPositions.slice(0, 3).map((p) => p.positionSlug);
      if (tc.expectedTopPositionSlug && top3.includes(tc.expectedTopPositionSlug)) hits += 1;
      expect(res.overallScore).toBeGreaterThanOrEqual(tc.expectedScoreRange[0]);
      expect(res.overallScore).toBeLessThanOrEqual(tc.expectedScoreRange[1]);
    }
    expect(hits / labeled.length).toBeGreaterThanOrEqual(0.9);
  });

  it('đạt 100% Pairwise Ranking Consistency (CV đúng ngành luôn thắng CV lệch ngành/sơ sài)', async () => {
    for (const pair of PAIRWISE_BENCHMARK_CASES) {
      const strong = await service.evaluateJobMatchSignals(
        extractSignalsFromRawText(pair.strongerCvText),
        pair.job,
        'vi',
        false,
      );
      const weak = await service.evaluateJobMatchSignals(
        extractSignalsFromRawText(pair.weakerCvText),
        pair.job,
        'vi',
        false,
      );
      expect(strong.overallScore).toBeGreaterThan(weak.overallScore);
    }
  });

  it('chống hallucination: loại bỏ positionId giả mạo từ LLM và kẹp biên độ điểm Hybrid', async () => {
    const firstPos = BENCHMARK_POSITIONS[0];
    expect(firstPos).toBeDefined();
    if (!firstPos) return;

    aiSettingsMock.getActiveCredentials.mockResolvedValue([
      { provider: 'GEMINI', modelName: 'gemini-2.5-flash', apiKey: 'test-key' },
    ]);
    multiLlmMock.reviewCvWithFailover.mockResolvedValue({
      provider: 'GEMINI',
      modelName: 'gemini-2.5-flash',
      output: {
        semanticScore: 100, // cố tình thổi phồng điểm trên CV sơ sài
        contentScore: 100,
        readabilityScore: 100,
        summary: 'Nhận xét từ LLM',
        strengths: ['Điểm mạnh 1'],
        weaknesses: ['Thiếu thông tin'],
        suggestions: [],
        suggestedPositions: [
          { positionId: 'fake-hallucinated-uuid', fitScore: 99, reason: 'Vị trí bịa' },
          {
            positionId: firstPos.id,
            fitScore: 60,
            reason: 'Vị trí có thật trong DB',
          },
        ],
      },
    });

    const sparseCase = CV_REVIEW_BENCHMARK_CASES.find((c) => c.id === 'cv-weak-sparse');
    expect(sparseCase).toBeDefined();
    if (!sparseCase) return;

    const res = await service.evaluateCvSignals(
      extractSignalsFromRawText(sparseCase.cvText),
      BENCHMARK_POSITIONS,
      BENCHMARK_SKILLS,
      'vi',
      true,
    );

    expect(res.mode).toBe('hybrid');
    // Hybrid clamping ngăn LLM thổi phồng CV rỗng lên 100 điểm
    expect(res.overallScore).toBeLessThanOrEqual(55);
    // Loại bỏ hoàn toàn positionId không tồn tại trong DB
    expect(res.suggestedPositions.every((p) => p.positionId !== 'fake-hallucinated-uuid')).toBe(
      true,
    );
    expect(res.suggestedPositions[0]?.positionId).toBe(firstPos.id);
  });

  it('chấm chính xác các case Job Match đa lĩnh vực và lệch ngành', async () => {
    for (const tc of JOB_MATCH_BENCHMARK_CASES) {
      const res = await service.evaluateJobMatchSignals(
        extractSignalsFromRawText(tc.cvText),
        tc.job,
        'vi',
        false,
      );
      expect(res.overallScore).toBeGreaterThanOrEqual(tc.expectedScoreRange[0]);
      expect(res.overallScore).toBeLessThanOrEqual(tc.expectedScoreRange[1]);
    }
  });
});
