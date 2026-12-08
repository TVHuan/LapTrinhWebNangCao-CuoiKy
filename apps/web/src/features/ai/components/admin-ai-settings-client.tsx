'use client';

import { useState, useTransition } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import type {
  AiConnectionTestResult,
  AiProvider,
  AiProviderSettingItem,
  Locale,
} from '@ltwnc/shared/client';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { testAiProviderAction, updateAiProviderAction } from '../admin-actions';

const MODEL_SUGGESTIONS: Record<AiProvider, string[]> = {
  GEMINI: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
  OPENAI: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
  CLAUDE: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest', 'claude-sonnet-4-20250514'],
};

const PROVIDER_META: Record<
  AiProvider,
  { badge: string; accent: string; keyHint: string; docsHint: string }
> = {
  GEMINI: {
    badge: 'Google AI Studio',
    accent: 'bg-blue-50 text-blue-700 border-blue-200',
    keyHint: 'AIzaSy...',
    docsHint: 'aistudio.google.com/apikey',
  },
  OPENAI: {
    badge: 'OpenAI Platform',
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    keyHint: 'sk-proj-...',
    docsHint: 'platform.openai.com/api-keys',
  },
  CLAUDE: {
    badge: 'Anthropic Console',
    accent: 'bg-amber-50 text-amber-800 border-amber-200',
    keyHint: 'sk-ant-api03-...',
    docsHint: 'console.anthropic.com/settings/keys',
  },
};

function ProviderCard({
  item,
  locale,
  onUpdated,
}: {
  item: AiProviderSettingItem;
  locale: Locale;
  onUpdated: (next: AiProviderSettingItem) => void;
}) {
  const vi = locale === 'vi';
  const meta = PROVIDER_META[item.provider];
  const presets = MODEL_SUGGESTIONS[item.provider];

  const [modelName, setModelName] = useState(item.modelName);
  const [isEnabled, setIsEnabled] = useState(item.isEnabled);
  const [priority, setPriority] = useState(item.priority);
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testResult, setTestResult] = useState<AiConnectionTestResult | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [saving, startSave] = useTransition();
  const [testing, startTest] = useTransition();

  const handleSave = (clearApiKey = false) => {
    if (isEnabled && !item.hasApiKey && !apiKey.trim() && !clearApiKey) {
      toast.error(
        vi
          ? `Vui lòng nhập API Key trước khi bật ${item.displayName}.`
          : `Please enter an API key before enabling ${item.displayName}.`,
      );
      return;
    }

    startSave(async () => {
      const res = await updateAiProviderAction(locale, item.provider, {
        modelName: modelName.trim() || presets[0]!,
        isEnabled: clearApiKey ? false : isEnabled,
        priority,
        apiKey: clearApiKey ? undefined : apiKey.trim() || undefined,
        clearApiKey,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      onUpdated(res.data);
      setIsEnabled(res.data.isEnabled);
      setModelName(res.data.modelName);
      setPriority(res.data.priority);
      setApiKey('');
      setTestResult(null);
      toast.success(
        clearApiKey
          ? vi
            ? `Đã xóa API Key của ${item.displayName}.`
            : `Cleared API key for ${item.displayName}.`
          : vi
            ? `Đã lưu cấu hình ${item.displayName}.`
            : `Saved ${item.displayName} settings.`,
      );
    });
  };

  const handleTest = () => {
    setTestResult(null);
    startTest(async () => {
      const res = await testAiProviderAction(locale, item.provider);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setTestResult(res.data);
      if (res.data.ok) {
        toast.success(
          vi
            ? `${item.displayName} kết nối thành công (${res.data.latencyMs} ms).`
            : `${item.displayName} connected (${res.data.latencyMs} ms).`,
        );
      } else {
        toast.error(res.data.message);
      }
    });
  };

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-xs">
      <div className="space-y-4">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.accent}`}
            >
              {meta.badge}
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-[#0f172a]">{item.displayName}</h2>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2">
            <span className="text-xs font-semibold text-[#475569]">
              {isEnabled ? (vi ? 'Đang bật' : 'Enabled') : vi ? 'Đang tắt' : 'Disabled'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled}
              aria-label={`${vi ? 'Bật/tắt' : 'Toggle'} ${item.displayName}`}
              onClick={() => setIsEnabled((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                isEnabled ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  isEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </label>
        </div>

        {/* Model Selection */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[#334155]">
            {vi ? 'Model sử dụng' : 'Model name'}
          </label>
          <input
            type="text"
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
            placeholder={presets[0]}
            className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] focus:border-emerald-600 focus:outline-none"
          />
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setModelName(preset)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  modelName === preset
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-[#475569] hover:border-emerald-400'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* API Key Input */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#334155]">
              <KeyRound size={13} className="text-emerald-700" />
              <span>API Key</span>
            </label>
            {item.hasApiKey ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <ShieldCheck size={12} />
                {vi ? `Đã lưu (${item.apiKeyMasked})` : `Saved (${item.apiKeyMasked})`}
              </span>
            ) : (
              <span className="text-[11px] font-medium text-amber-700">
                {vi ? 'Chưa có key' : 'Not configured'}
              </span>
            )}
          </div>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                item.hasApiKey
                  ? vi
                    ? 'Để trống để giữ nguyên key đã lưu, hoặc nhập key mới...'
                    : 'Leave blank to keep saved key, or enter new key...'
                  : meta.keyHint
              }
              autoComplete="off"
              className="w-full rounded-xl border border-[#cbd5e1] bg-white py-2 pl-3 pr-10 text-sm text-[#0f172a] focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              aria-label={showKey ? 'Hide key' : 'Show key'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a]"
            >
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <p className="text-[11px] text-[#64748b]">
            {vi ? 'Lấy API key tại:' : 'Get key at:'}{' '}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">{meta.docsHint}</code>
          </p>
        </div>

        {/* Priority */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#edf1ef] bg-[#f8fafc] px-3 py-2.5">
          <div>
            <div className="text-xs font-bold text-[#334155]">
              {vi ? 'Thứ tự ưu tiên (Failover)' : 'Failover priority'}
            </div>
            <div className="text-[11px] text-[#64748b]">
              {vi ? 'Số nhỏ hơn được ưu tiên gọi trước (1 = cao nhất)' : 'Lower number runs first'}
            </div>
          </div>
          <input
            type="number"
            min={1}
            max={10}
            value={priority}
            onChange={(e) => setPriority(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
            className="w-16 rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-center text-sm font-bold text-[#0f172a]"
          />
        </div>

        {/* Connection Test Banner */}
        {testResult && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
              testResult.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
            ) : (
              <XCircle size={15} className="mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="font-bold">
                {testResult.ok
                  ? vi
                    ? `Kết nối thành công (${testResult.latencyMs} ms)`
                    : `Connected (${testResult.latencyMs} ms)`
                  : vi
                    ? 'Kết nối thất bại'
                    : 'Connection failed'}
              </div>
              <p className="mt-0.5 break-words">{testResult.message}</p>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#f1f5f9] pt-4">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={testing || saving}
            onClick={handleTest}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-bold text-[#334155] hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-50"
          >
            {testing ? <Loader2 size={13} className="animate-spin" /> : <PlugZap size={13} />}
            {vi ? 'Kiểm tra' : 'Test'}
          </button>
          {item.hasApiKey && (
            <button
              type="button"
              disabled={saving || testing}
              onClick={() => setConfirmClearOpen(true)}
              title={vi ? 'Xóa API Key đã lưu' : 'Clear saved API key'}
              className="inline-flex items-center gap-1 rounded-lg border border-[#f1d4ce] bg-[#fff5f5] px-2.5 py-1.5 text-xs font-bold text-[#b91c1c] hover:bg-[#fee2e2] disabled:opacity-50"
            >
              <Trash2 size={13} />
              {vi ? 'Xóa key' : 'Clear'}
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={saving || testing}
          onClick={() => handleSave(false)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-emerald-800 disabled:opacity-50"
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          {saving ? (vi ? 'Đang lưu...' : 'Saving...') : vi ? 'Lưu cấu hình' : 'Save'}
        </button>
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        title={vi ? `Xóa API Key của ${item.displayName}?` : `Clear ${item.displayName} API key?`}
        description={
          vi
            ? 'API Key đã mã hóa sẽ bị xóa khỏi hệ thống và model này sẽ tự động tắt.'
            : 'The encrypted API key will be deleted and this provider will be disabled.'
        }
        confirmLabel={vi ? 'Xóa key' : 'Clear key'}
        cancelLabel={vi ? 'Hủy' : 'Cancel'}
        destructive
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          setConfirmClearOpen(false);
          handleSave(true);
        }}
      />
    </article>
  );
}

export function AdminAiSettingsClient({
  locale,
  initialSettings,
}: {
  locale: Locale;
  initialSettings: AiProviderSettingItem[];
}) {
  const vi = locale === 'vi';
  const [settings, setSettings] = useState<AiProviderSettingItem[]>(initialSettings);

  const enabledList = [...settings]
    .filter((s) => s.isEnabled && s.hasApiKey)
    .sort((a, b) => a.priority - b.priority);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0f172a]">
            <Sparkles size={22} className="text-emerald-700" />
            {vi ? 'Cài đặt AI (Gemini, ChatGPT, Claude)' : 'AI Provider Settings'}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {vi
              ? 'Cấu hình API Key (mã hóa AES-256-GCM trong database), chọn model và bật/tắt nhiều nhà cung cấp AI cho chức năng Đánh giá CV & Độ phù hợp việc làm.'
              : 'Configure encrypted API keys (AES-256-GCM), pick models, and enable multi-provider failover for CV Review & Job Match.'}
          </p>
        </div>
      </div>

      {/* Live Failover Chain Summary */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm">
        <div className="font-bold text-emerald-950">
          {vi ? 'Chuỗi thực thi AI hiện tại (Failover Chain):' : 'Active AI Failover Chain:'}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          {enabledList.length > 0 ? (
            <>
              {enabledList.map((s, idx) => (
                <span
                  key={s.provider}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-3 py-1 font-bold text-emerald-900"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-700 text-[10px] text-white">
                    {idx + 1}
                  </span>
                  {s.displayName} ({s.modelName})
                </span>
              ))}
              <span className="text-[#64748b]">→</span>
            </>
          ) : (
            <span className="font-medium text-amber-800">
              {vi
                ? 'Chưa bật nhà cung cấp LLM nào — hệ thống đang chạy bằng '
                : 'No LLM provider enabled — running on '}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700">
            Deterministic ATS Engine (Fallback)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {settings.map((item) => (
          <ProviderCard
            key={item.provider}
            item={item}
            locale={locale}
            onUpdated={(next) =>
              setSettings((prev) => prev.map((x) => (x.provider === next.provider ? next : x)))
            }
          />
        ))}
      </div>
    </div>
  );
}
