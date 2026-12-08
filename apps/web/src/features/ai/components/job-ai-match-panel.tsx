'use client';

import { useState, useTransition } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import type { JobMatchEvaluationResult, JobMatchVerdict, Locale } from '@ltwnc/shared/client';
import { evaluateJobMatchAction, evaluateJobMatchUploadAction } from '../actions';

function matchVerdictBadge(verdict: JobMatchVerdict, vi: boolean) {
  switch (verdict) {
    case 'STRONG_FIT':
      return {
        label: vi ? 'Rất phù hợp' : 'Strong fit',
        cls: 'bg-emerald-100 text-emerald-800',
      };
    case 'GOOD_FIT':
      return {
        label: vi ? 'Phù hợp tốt' : 'Good fit',
        cls: 'bg-teal-100 text-teal-800',
      };
    case 'PARTIAL_FIT':
      return {
        label: vi ? 'Phù hợp một phần' : 'Partial fit',
        cls: 'bg-amber-100 text-amber-800',
      };
    default:
      return {
        label: vi ? 'Mức độ khớp thấp' : 'Low fit',
        cls: 'bg-red-100 text-red-800',
      };
  }
}

export function JobAiMatchPanel({
  locale,
  jobId,
  cvDocumentId,
  cvFileId,
  uploadFile,
}: {
  locale: Locale;
  jobId: string;
  cvDocumentId?: string;
  cvFileId?: string;
  uploadFile?: File | null;
}) {
  const vi = locale === 'vi';
  const [result, setResult] = useState<JobMatchEvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const canAnalyze = Boolean(cvDocumentId || cvFileId || uploadFile);

  const handleAnalyze = () => {
    setError(null);
    if (!canAnalyze) {
      setError(
        vi
          ? 'Vui lòng chọn một CV hoặc tải tệp PDF lên trước khi phân tích.'
          : 'Please select a CV or upload a PDF file first.',
      );
      return;
    }
    startTransition(async () => {
      let res;
      if (uploadFile && !cvFileId && !cvDocumentId) {
        const fd = new FormData();
        fd.set('jobId', jobId);
        fd.set('file', uploadFile);
        res = await evaluateJobMatchUploadAction(locale, fd);
      } else {
        res = await evaluateJobMatchAction(locale, { jobId, cvDocumentId, cvFileId });
      }
      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      setResult(res.data);
    });
  };

  const badge = result ? matchVerdictBadge(result.verdict, vi) : null;

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 text-white">
            <Sparkles size={14} />
          </span>
          <div>
            <h3 className="text-xs font-bold text-[#0f172a]">
              {vi ? 'AI đánh giá độ phù hợp với vị trí này' : 'AI Job Match Analysis'}
            </h3>
            <p className="text-[11px] text-[#475569]">
              {vi
                ? 'So khớp CV đang chọn với mô tả & yêu cầu của công việc'
                : 'Compare your selected CV against this job description'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={handleAnalyze}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-emerald-800 disabled:opacity-50"
        >
          {pending ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
          {pending
            ? vi
              ? 'Đang phân tích...'
              : 'Analyzing...'
            : result
              ? vi
                ? 'Phân tích lại'
                : 'Re-analyze'
              : vi
                ? 'Phân tích ngay'
                : 'Analyze now'}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2.5 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-3.5 space-y-3 border-t border-emerald-200/80 pt-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black text-emerald-800">{result.overallScore}%</span>
              {badge && (
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}>
                  {badge.label}
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold text-[#64748b]">
              {result.mode === 'hybrid'
                ? `Hybrid AI (${result.model}) · Rule ${result.ruleScore}%`
                : 'ATS Rule Engine'}
            </span>
          </div>

          <p className="leading-relaxed text-[#1e293b]">{result.summary}</p>

          {(result.matchedSkills.length > 0 || result.missingSkills.length > 0) && (
            <div className="space-y-1.5">
              {result.matchedSkills.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-semibold text-emerald-800">
                    {vi ? 'Khớp:' : 'Matched:'}
                  </span>
                  {result.matchedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                    >
                      <CheckCircle2 size={11} />
                      {sk}
                    </span>
                  ))}
                </div>
              )}
              {result.missingSkills.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-semibold text-amber-800">
                    {vi ? 'Còn thiếu:' : 'Missing:'}
                  </span>
                  {result.missingSkills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                    >
                      <AlertTriangle size={11} />
                      {sk}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {result.recommendations.length > 0 && (
            <div className="rounded-lg border border-emerald-200 bg-white p-2.5">
              <div className="mb-1 font-bold text-[#0f172a]">
                {vi ? 'Gợi ý trước khi nộp đơn:' : 'Tips before applying:'}
              </div>
              <ul className="space-y-1 text-[#334155]">
                {result.recommendations.slice(0, 3).map((rec, i) => (
                  <li key={i}>• {rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
