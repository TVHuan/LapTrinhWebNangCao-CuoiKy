# InternPath AI Evaluation Benchmark Report

- **Mode:** Deterministic ATS Engine (Layer 1)
- **Generated At:** 2026-12-08T18:57:27.122Z
- **Total Golden Cases:** 16 (9 CV Review + 7 Job Match) + 5 Pairwise Ranking Pairs

## Summary Metrics (5 Dimensions)

| Metric | Result | Target | Status |
|---|---|---|---|
| **1. Score Range Accuracy** | 100.0% (16/16) | >= 85% | PASS |
| **1b. Mean Absolute Range Error (MAE)** | 0.00 pts | <= 10 pts | PASS |
| **2. Pairwise Ranking Consistency** | 100.0% (5/5) | >= 95% | PASS |
| **3. Position Top-3 Recall (Multi-Industry)** | 100.0% (8/8) | >= 90% | PASS |
| **4. Hallucinated Position IDs** | 0 | 0 | PASS |
| **5. Repeatability Drift / Avg Latency** | 0 pts / 0.69 ms | <= 5 pts / < 4000 ms | PASS |

## CV Review Cases (Multi-Industry)

| Case ID | Domain | Score | Expected | Range | Top-3 Position | Latency |
|---|---|---|---|---|---|---|
| cv-fe-strong | IT - Frontend | 96 | 75–100 | PASS | PASS | 3.89ms |
| cv-be-strong | IT - Backend | 94 | 75–100 | PASS | PASS | 0.88ms |
| cv-da-strong | Data Analytics | 91 | 75–100 | PASS | PASS | 0.45ms |
| cv-mkt-strong | Digital Marketing | 90 | 75–100 | PASS | PASS | 0.39ms |
| cv-acc-strong | Accounting & Finance | 85 | 75–100 | PASS | PASS | 0.41ms |
| cv-hr-strong | Human Resources | 84 | 75–100 | PASS | PASS | 0.37ms |
| cv-uiux-strong | UI/UX Design | 84 | 75–100 | PASS | PASS | 0.40ms |
| cv-qa-strong | QA / Tester | 75 | 72–100 | PASS | PASS | 0.37ms |
| cv-weak-sparse | Weak / Incomplete | 21 | 0–42 | PASS | N/A | 0.73ms |

## Job Match Cases (Multi-Industry & Cross-Domain)

| Case ID | Domain | Score | Expected | Range | Latency |
|---|---|---|---|---|---|
| match-fe-high | IT - Frontend | 100 | 75–100 | PASS | 0.52ms |
| match-fe-cross-mismatch | Cross-Domain Mismatch | 12 | 0–30 | PASS | 1.92ms |
| match-acc-high | Accounting | 100 | 75–100 | PASS | 0.25ms |
| match-acc-cross-mismatch | Cross-Domain Mismatch | 12 | 0–30 | PASS | 0.14ms |
| match-mkt-high | Digital Marketing | 100 | 75–100 | PASS | 0.14ms |
| match-da-high | Data Analytics | 100 | 75–100 | PASS | 0.15ms |
| match-weak-cv | Weak CV | 2 | 0–32 | PASS | 0.10ms |

## Pairwise Ranking Consistency

| Pair ID | Domain | Stronger CV | Weaker CV | Result |
|---|---|---|---|---|
| pair-fe | IT - Frontend | 100 | 12 | PASS |
| pair-acc | Accounting | 100 | 12 | PASS |
| pair-mkt | Digital Marketing | 100 | 17 | PASS |
| pair-da | Data Analytics | 100 | 31 | PASS |
| pair-fe-vs-sparse | Frontend vs Sparse | 100 | 2 | PASS |
