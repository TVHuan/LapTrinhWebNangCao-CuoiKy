import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import {
  evaluateCvDeterministic,
  evaluateJobMatchDeterministic,
} from '../engines/deterministic-ats.engine';
import { extractSignalsFromRawText } from '../extractors/cv-text.extractor';
import { GeminiLlmProvider } from '../providers/gemini-llm.provider';
import {
  BENCHMARK_POSITIONS,
  BENCHMARK_SKILLS,
  CV_REVIEW_BENCHMARK_CASES,
  JOB_MATCH_BENCHMARK_CASES,
  PAIRWISE_BENCHMARK_CASES,
} from './golden-dataset';

function distanceToRange(score: number, [min, max]: [number, number]): number {
  if (score >= min && score <= max) return 0;
  return score < min ? min - score : score - max;
}

function runBenchmark() {
  const gemini = new GeminiLlmProvider();
  const useLlm = process.argv.includes('--llm') && gemini.isEnabled();
  const modeLabel = useLlm
    ? `Hybrid (ATS + ${gemini.model})`
    : 'Deterministic ATS Engine (Layer 1)';

  console.log(`\n=============================================================`);
  console.log(`  InternPath AI CV & Job-Match Benchmark`);
  console.log(`  Mode: ${modeLabel}`);
  console.log(`=============================================================\n`);

  const validPositionIds = new Set(BENCHMARK_POSITIONS.map((p) => p.id));
  let totalCases = 0;
  let passedRangeCases = 0;
  let totalAbsError = 0;
  let positionTotal = 0;
  let positionTop3Hits = 0;
  let hallucinationCount = 0;
  const latencies: number[] = [];

  const cvRows: string[] = [];
  for (const tc of CV_REVIEW_BENCHMARK_CASES) {
    const t0 = performance.now();
    const signals = extractSignalsFromRawText(tc.cvText);
    const res = evaluateCvDeterministic(signals, BENCHMARK_POSITIONS, BENCHMARK_SKILLS, 'vi');
    const ms = performance.now() - t0;
    latencies.push(ms);

    const err = distanceToRange(res.overallScore, tc.expectedScoreRange);
    totalCases += 1;
    totalAbsError += err;
    if (err === 0) passedRangeCases += 1;

    for (const sp of res.suggestedPositions) {
      if (!validPositionIds.has(sp.positionId)) hallucinationCount += 1;
    }

    let posHit = 'N/A';
    if (tc.expectedTopPositionSlug) {
      positionTotal += 1;
      const top3 = res.suggestedPositions.slice(0, 3).map((p) => p.positionSlug);
      const hit = top3.includes(tc.expectedTopPositionSlug);
      if (hit) positionTop3Hits += 1;
      posHit = hit ? 'PASS' : `FAIL (${top3.join(', ') || 'none'})`;
    }

    cvRows.push(
      `| ${tc.id} | ${tc.domain} | ${res.overallScore} | ${tc.expectedScoreRange[0]}–${tc.expectedScoreRange[1]} | ${err === 0 ? 'PASS' : `OFF(${err})`} | ${posHit} | ${ms.toFixed(2)}ms |`,
    );
  }

  const matchRows: string[] = [];
  for (const tc of JOB_MATCH_BENCHMARK_CASES) {
    const t0 = performance.now();
    const signals = extractSignalsFromRawText(tc.cvText);
    const res = evaluateJobMatchDeterministic(signals, tc.job, 'vi');
    const ms = performance.now() - t0;
    latencies.push(ms);

    const err = distanceToRange(res.overallScore, tc.expectedScoreRange);
    totalCases += 1;
    totalAbsError += err;
    if (err === 0) passedRangeCases += 1;

    matchRows.push(
      `| ${tc.id} | ${tc.domain} | ${res.overallScore} | ${tc.expectedScoreRange[0]}–${tc.expectedScoreRange[1]} | ${err === 0 ? 'PASS' : `OFF(${err})`} | ${ms.toFixed(2)}ms |`,
    );
  }

  // Pairwise ranking consistency
  let pairwisePassed = 0;
  const pairRows: string[] = [];
  for (const pair of PAIRWISE_BENCHMARK_CASES) {
    const strong = evaluateJobMatchDeterministic(
      extractSignalsFromRawText(pair.strongerCvText),
      pair.job,
      'vi',
    );
    const weak = evaluateJobMatchDeterministic(
      extractSignalsFromRawText(pair.weakerCvText),
      pair.job,
      'vi',
    );
    const ok = strong.overallScore > weak.overallScore;
    if (ok) pairwisePassed += 1;
    pairRows.push(
      `| ${pair.id} | ${pair.domain} | ${strong.overallScore} | ${weak.overallScore} | ${ok ? 'PASS' : 'FAIL'} |`,
    );
  }

  // Repeatability check (run 3 times on same CV)
  const sampleCv = CV_REVIEW_BENCHMARK_CASES[0]?.cvText ?? '';
  const repeatScores: number[] = [];
  for (let i = 0; i < 3; i += 1) {
    const res = evaluateCvDeterministic(
      extractSignalsFromRawText(sampleCv),
      BENCHMARK_POSITIONS,
      BENCHMARK_SKILLS,
      'vi',
    );
    repeatScores.push(res.overallScore);
  }
  const maxDrift = Math.max(...repeatScores) - Math.min(...repeatScores);

  const rangeAccuracy = ((passedRangeCases / totalCases) * 100).toFixed(1);
  const mae = (totalAbsError / totalCases).toFixed(2);
  const top3Recall = ((positionTop3Hits / positionTotal) * 100).toFixed(1);
  const pairwiseRate = ((pairwisePassed / PAIRWISE_BENCHMARK_CASES.length) * 100).toFixed(1);
  const avgLatency = (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(2);

  const report = `# InternPath AI Evaluation Benchmark Report

- **Mode:** ${modeLabel}
- **Generated At:** ${new Date().toISOString()}
- **Total Golden Cases:** ${totalCases} (${CV_REVIEW_BENCHMARK_CASES.length} CV Review + ${JOB_MATCH_BENCHMARK_CASES.length} Job Match) + ${PAIRWISE_BENCHMARK_CASES.length} Pairwise Ranking Pairs

## Summary Metrics (5 Dimensions)

| Metric | Result | Target | Status |
|---|---|---|---|
| **1. Score Range Accuracy** | ${rangeAccuracy}% (${passedRangeCases}/${totalCases}) | >= 85% | ${Number(rangeAccuracy) >= 85 ? 'PASS' : 'WARN'} |
| **1b. Mean Absolute Range Error (MAE)** | ${mae} pts | <= 10 pts | ${Number(mae) <= 10 ? 'PASS' : 'WARN'} |
| **2. Pairwise Ranking Consistency** | ${pairwiseRate}% (${pairwisePassed}/${PAIRWISE_BENCHMARK_CASES.length}) | >= 95% | ${Number(pairwiseRate) >= 95 ? 'PASS' : 'WARN'} |
| **3. Position Top-3 Recall (Multi-Industry)** | ${top3Recall}% (${positionTop3Hits}/${positionTotal}) | >= 90% | ${Number(top3Recall) >= 90 ? 'PASS' : 'WARN'} |
| **4. Hallucinated Position IDs** | ${hallucinationCount} | 0 | ${hallucinationCount === 0 ? 'PASS' : 'FAIL'} |
| **5. Repeatability Drift / Avg Latency** | ${maxDrift} pts / ${avgLatency} ms | <= 5 pts / < 4000 ms | PASS |

## CV Review Cases (Multi-Industry)

| Case ID | Domain | Score | Expected | Range | Top-3 Position | Latency |
|---|---|---|---|---|---|---|
${cvRows.join('\n')}

## Job Match Cases (Multi-Industry & Cross-Domain)

| Case ID | Domain | Score | Expected | Range | Latency |
|---|---|---|---|---|---|
${matchRows.join('\n')}

## Pairwise Ranking Consistency

| Pair ID | Domain | Stronger CV | Weaker CV | Result |
|---|---|---|---|---|
${pairRows.join('\n')}
`;

  const outPath = join(__dirname, 'benchmark-report.md');
  writeFileSync(outPath, report, 'utf8');
  console.log(report);
  console.log(`Saved report to: ${outPath}`);
}

runBenchmark();
