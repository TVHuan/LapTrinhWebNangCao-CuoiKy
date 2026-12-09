'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { CvReviewResult, CvReviewVerdict, Locale } from '@ltwnc/shared/client';
import { evaluateCvAction } from '../actions';
import { createPortal } from 'react-dom';

function verdictStyle(verdict: CvReviewVerdict, vi: boolean) {
  switch (verdict) {
    case 'EXCELLENT':
      return {
        label: vi ? 'Xuất sắc' : 'Excellent',
        cls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      };
    case 'GOOD':
      return {
        label: vi ? 'Tốt' : 'Good',
        cls: 'bg-teal-100 text-teal-800 border-teal-300',
      };
    case 'FAIR':
      return {
        label: vi ? 'Khá — nên tối ưu thêm' : 'Fair — needs polish',
        cls: 'bg-amber-100 text-amber-800 border-amber-300',
      };
    default:
      return {
        label: vi ? 'Cần cải thiện nhiều' : 'Needs improvement',
        cls: 'bg-red-100 text-red-800 border-red-300',
      };
  }
}

function scoreColor(score: number) {
  if (score >= 80) return 'text-emerald-700';
  if (score >= 60) return 'text-teal-700';
  if (score >= 45) return 'text-amber-600';
  return 'text-red-600';
}

function barColor(score: number) {
  if (score >= 80) return 'bg-emerald-600';
  if (score >= 60) return 'bg-teal-600';
  if (score >= 45) return 'bg-amber-500';
  return 'bg-red-500';
}

export function CvAiReviewButton({
  locale,
  cvDocumentId,
  cvFileId,
  beforeAnalyze,
  compact = false,
}: {
  locale: Locale;
  cvDocumentId?: string;
  cvFileId?: string;
  /** Optional hook (e.g. auto-save dirty CV Studio edits before evaluating). */
  beforeAnalyze?: () => Promise<boolean>;
  compact?: boolean;
}) {
  const vi = locale === 'vi';
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<CvReviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const runAnalysis = () => {
    setOpen(true);
    setError(null);
    startTransition(async () => {
      if (beforeAnalyze) {
        const ok = await beforeAnalyze();
        if (!ok) {
          setError(vi ? 'Vui lòng lưu CV trước khi đánh giá.' : 'Please save your CV first.');
          return;
        }
      }
      const res = await evaluateCvAction(locale, { cvDocumentId, cvFileId });
      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      setResult(res.data);
    });
  };

  const verdict = result ? verdictStyle(result.verdict, vi) : null;

  return (
    <>
      <button
        type="button"
        onClick={runAnalysis}
        disabled={pending}
        className={
          compact
            ? 'inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50'
            : 'inline-flex items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50'
        }
      >
        <Sparkles size={14} className="shrink-0" />
        <span>{vi ? 'Đánh giá CV bằng AI' : 'AI CV Review'}</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        // Portal ra body để modal không bị kẹt trong stacking context của khối cha.
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={vi ? 'Kết quả AI đánh giá CV' : 'AI CV Evaluation Result'}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            onClick={() => !pending && setOpen(false)}
          >
            <div
              className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Sparkles size={19} />
                  </span>
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0f172a]">
                      {vi ? 'AI Đánh giá CV & Gợi ý vị trí' : 'AI CV Review & Role Suggestions'}
                    </h2>
                    <p className="text-xs text-[#64748b]">
                      {vi
                        ? 'Phân tích chuẩn ATS 2 tầng (Rule Engine + LLM đa lĩnh vực)'
                        : '2-layer ATS + Semantic AI analysis across industries'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setOpen(false)}
                  aria-label={vi ? 'Đóng' : 'Close'}
                  className="rounded-lg p-1.5 text-[#64748b] hover:bg-slate-100 hover:text-[#0f172a]"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                {pending ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                    <Loader2 size={34} className="animate-spin text-emerald-700" />
                    <p className="text-sm font-bold text-[#0f172a]">
                      {vi
                        ? 'AI đang đọc cấu trúc CV, chấm điểm ATS và đối chiếu vị trí phù hợp...'
                        : 'Analyzing CV structure, ATS readiness, and matching roles...'}
                    </p>
                    <p className="text-xs text-[#64748b]">
                      {vi ? 'Quá trình thường mất 1–5 giây.' : 'This usually takes 1–5 seconds.'}
                    </p>
                  </div>
                ) : error ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                  </div>
                ) : result ? (
                  <>
                    {/* Score Overview */}
                    <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-5 sm:grid-cols-[160px_1fr]">
                      <div className="flex flex-col items-center justify-center rounded-xl border border-[#e2e8f0] bg-white p-4 text-center">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                          {vi ? 'Tổng điểm' : 'Overall'}
                        </span>
                        <span
                          className={`mt-1 text-4xl font-black ${scoreColor(result.overallScore)}`}
                        >
                          {result.overallScore}
                          <span className="text-base font-semibold text-[#94a3b8]">/100</span>
                        </span>
                        {verdict && (
                          <span
                            className={`mt-2 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${verdict.cls}`}
                          >
                            {verdict.label}
                          </span>
                        )}
                        <span className="mt-1.5 text-[10px] font-medium text-[#64748b]">
                          {result.mode === 'hybrid'
                            ? `Hybrid AI (${result.model})`
                            : 'ATS Engine (Layer 1)'}
                        </span>
                      </div>

                      <div className="flex flex-col justify-between gap-3">
                        <p className="text-sm leading-relaxed text-[#1e293b]">{result.summary}</p>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                          {(
                            [
                              [vi ? 'Chuẩn ATS' : 'ATS Format', result.atsScore],
                              [vi ? 'Nội dung & Số liệu' : 'Content & Impact', result.contentScore],
                              [vi ? 'Kỹ năng' : 'Skills', result.skillsScore],
                              [vi ? 'Độ rõ ràng' : 'Readability', result.readabilityScore],
                            ] as const
                          ).map(([label, val]) => (
                            <div key={label}>
                              <div className="mb-1 flex justify-between text-xs font-semibold text-[#334155]">
                                <span>{label}</span>
                                <span>{val}%</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className={`h-full rounded-full ${barColor(val)}`}
                                  style={{ width: `${val}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Suggested Positions (Grounded to DB) */}
                    {result.suggestedPositions.length > 0 && (
                      <section className="space-y-2.5">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-[#0f172a]">
                          <Briefcase size={16} className="text-emerald-700" />
                          {vi
                            ? 'Vị trí công việc phù hợp nhất với CV này'
                            : 'Best-fit job positions'}
                        </h3>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {result.suggestedPositions.map((pos) => (
                            <div
                              key={pos.positionId}
                              className="flex flex-col justify-between gap-2 rounded-xl border border-[#e2e8f0] bg-white p-3.5 shadow-2xs"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <strong className="text-sm font-bold text-[#0f172a]">
                                    {pos.positionName}
                                  </strong>
                                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
                                    {pos.fitScore}%
                                  </span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                                  {pos.reason}
                                </p>
                              </div>
                              <Link
                                href={`/${locale}/jobs?positionId=${pos.positionId}`}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                              >
                                {vi ? 'Xem tin tuyển dụng vị trí này' : 'Browse matching jobs'}
                                <ArrowRight size={12} />
                              </Link>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* Strengths & Weaknesses */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <section className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                          <CheckCircle2 size={14} />
                          {vi ? 'Điểm mạnh' : 'Strengths'}
                        </h3>
                        <ul className="space-y-1.5 text-xs leading-relaxed text-[#1e293b]">
                          {result.strengths.map((item, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </section>

                      <section className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
                          <AlertTriangle size={14} />
                          {vi ? 'Điểm cần cải thiện' : 'Areas to improve'}
                        </h3>
                        {result.weaknesses.length ? (
                          <ul className="space-y-1.5 text-xs leading-relaxed text-[#1e293b]">
                            {result.weaknesses.map((item, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-[#475569]">
                            {vi ? 'Không phát hiện lỗi nghiêm trọng.' : 'No major issues detected.'}
                          </p>
                        )}
                      </section>
                    </div>

                    {/* Actionable Suggestions */}
                    {result.suggestions.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-sm font-bold text-[#0f172a]">
                          {vi ? 'Gợi ý chỉnh sửa cụ thể' : 'Actionable suggestions'}
                        </h3>
                        <div className="space-y-2">
                          {result.suggestions.map((s, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-[#e2e8f0] bg-white p-3.5 text-xs"
                            >
                              <div className="mb-1 flex items-center justify-between gap-2">
                                <span className="font-bold text-[#0f172a]">{s.section}</span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    s.priority === 'HIGH'
                                      ? 'bg-red-100 text-red-700'
                                      : s.priority === 'MEDIUM'
                                        ? 'bg-amber-100 text-amber-700'
                                        : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {s.priority === 'HIGH'
                                    ? vi
                                      ? 'Ưu tiên cao'
                                      : 'High'
                                    : s.priority === 'MEDIUM'
                                      ? vi
                                        ? 'Trung bình'
                                        : 'Medium'
                                      : vi
                                        ? 'Thấp'
                                        : 'Low'}
                                </span>
                              </div>
                              <p className="text-[#64748b]">{s.issue}</p>
                              <p className="mt-1 font-medium text-emerald-800">
                                → {s.recommendation}
                              </p>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* ATS Checklist */}
                    <section className="space-y-2">
                      <h3 className="text-sm font-bold text-[#0f172a]">
                        {vi ? 'Kiểm tra tiêu chuẩn ATS' : 'ATS Compliance Checklist'}
                      </h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {result.atsChecks.map((chk) => (
                          <div
                            key={chk.key}
                            className="flex items-start gap-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-2.5 text-xs"
                          >
                            {chk.passed ? (
                              <CheckCircle2
                                size={15}
                                className="mt-0.5 shrink-0 text-emerald-600"
                              />
                            ) : (
                              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-500" />
                            )}
                            <div>
                              <div className="font-semibold text-[#0f172a]">{chk.label}</div>
                              <div className="text-[11px] text-[#64748b]">{chk.detail}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                ) : null}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-6 py-3">
                <button
                  type="button"
                  disabled={pending}
                  onClick={runAnalysis}
                  className="rounded-lg border border-emerald-300 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                >
                  {vi ? 'Phân tích lại' : 'Re-analyze'}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  {vi ? 'Đóng' : 'Close'}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
