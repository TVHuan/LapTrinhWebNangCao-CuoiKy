'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { CURRENCIES, JOB_SKILLS_MAX, createJobSchema, jobPublishBlockers } from '@ltwnc/shared';
import { JobStatus, WorkMode } from '@ltwnc/shared/client';

import dynamic from 'next/dynamic';
const MarkdownPreview = dynamic(() =>
  import('@/components/backoffice/markdown-preview').then((module) => module.MarkdownPreview),
);
import { useUnsavedChangesWarning } from '@/hooks/use-unsaved-changes-warning';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { Textarea } from '@/components/ui/textarea';
import enRecruiter from '@/messages/en/recruiter.json';
import viRecruiter from '@/messages/vi/recruiter.json';

import {
  closeRecruiterJobAction,
  createRecruiterJobAction,
  publishRecruiterJobAction,
  updateRecruiterJobAction,
} from './actions';

import type {
  CreateJobInput,
  JobSkillInput,
  Locale,
  LocationItem,
  RecruiterJob,
  SkillItem,
  IndustryItem,
  WorkModeItem,
  PositionItem,
} from '@ltwnc/shared';

export interface JobFormProps {
  locale: Locale;
  job?: RecruiterJob;
  skillsCatalog: SkillItem[];
  locations: LocationItem[];
  industries?: IndustryItem[];
  workModes?: WorkModeItem[];
  positions?: PositionItem[];
}

/** "5000000" → "5.000.000" (vi) / "5,000,000" (en); ô trống giữ trống. */
function formatMoney(value: number | null | undefined, locale: Locale): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  return value.toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN');
}

/** Bỏ mọi ký tự không phải số ("5.000.000 đ" → 5000000). */
function parseMoney(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  return digits ? Number(digits) : null;
}

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function JobForm({
  locale,
  job,
  skillsCatalog,
  locations,
  industries = [],
  workModes = [],
  positions = [],
}: JobFormProps) {
  const router = useRouter();
  const msg = locale === 'en' ? enRecruiter : viRecruiter;

  const [includeEnglish, setIncludeEnglish] = useState(Boolean(job?.translations.en));
  const [previewMode, setPreviewMode] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<JobSkillInput[]>(job?.skills ?? []);
  const [expiresLocal, setExpiresLocal] = useState(toDatetimeLocalValue(job?.expiresAt));
  const [transitionBusy, setTransitionBusy] = useState(false);
  const [skillIndustry, setSkillIndustry] = useState('');
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const minDeadline = useMemo(() => new Date(), []);

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CreateJobInput>({
    resolver: zodResolver(createJobSchema) as never,
    defaultValues: {
      workMode: job?.workMode ?? WorkMode.ONSITE,
      isPaid: job?.isPaid ?? false,
      salaryMin: job?.salaryMin ?? undefined,
      salaryMax: job?.salaryMax ?? undefined,
      currency: job?.currency ?? 'VND',
      locationId: job?.locationId ?? undefined,
      positionId: job?.positionId ?? undefined,
      address: job?.address ?? '',
      quantity: job?.quantity ?? 1,
      expiresAt: job?.expiresAt ?? undefined,
      skills: job?.skills ?? [],
      translations: {
        vi: {
          title: job?.translations.vi.title ?? '',
          description: job?.translations.vi.description ?? '',
          requirements: job?.translations.vi.requirements ?? '',
          benefits: job?.translations.vi.benefits ?? '',
        },
        en: job?.translations.en
          ? {
              title: job.translations.en.title,
              description: job.translations.en.description ?? '',
              requirements: job.translations.en.requirements ?? '',
              benefits: job.translations.en.benefits ?? '',
            }
          : null,
      },
    },
  });

  const [extrasDirty, setExtrasDirty] = useState(false);
  useUnsavedChangesWarning(
    isDirty || extrasDirty,
    locale === 'en'
      ? 'This job has unsaved changes. Leave without saving?'
      : 'Tin tuyển dụng có thay đổi chưa lưu. Bạn vẫn muốn rời trang?',
  );

  const isPaid = useWatch({ control, name: 'isPaid' });
  const salaryMin = useWatch({ control, name: 'salaryMin' });
  const salaryMax = useWatch({ control, name: 'salaryMax' });
  const salaryOrderError =
    isPaid && salaryMin != null && salaryMax != null && salaryMin > salaryMax
      ? msg.jobs.salaryOrder
      : undefined;
  const title = useWatch({ control, name: 'translations.vi.title' });
  const preview = previewMode ? getValues('translations.vi') : undefined;

  // Bỏ tick "có lương" thì xóa lương: ô lương đã ẩn nên lỗi schema sẽ không hiện ra.
  useEffect(() => {
    if (!isPaid) {
      setValue('salaryMin', null);
      setValue('salaryMax', null);
    }
  }, [isPaid, setValue]);

  const blockers = useMemo(
    () =>
      jobPublishBlockers(
        {
          expiresAt: expiresLocal ? new Date(expiresLocal).toISOString() : null,
          hasVietnamese: (title?.trim().length ?? 0) >= 5,
          skillCount: selectedSkills.length,
        },
        new Date(),
      ),
    [expiresLocal, title, selectedSkills.length],
  );

  function toggleSkill(skillId: string) {
    setExtrasDirty(true);
    setSelectedSkills((prev) => {
      const exists = prev.find((s) => s.skillId === skillId);
      if (exists) {
        return prev.filter((s) => s.skillId !== skillId);
      }
      if (prev.length >= JOB_SKILLS_MAX) return prev;
      return [...prev, { skillId, isRequired: true }];
    });
  }

  function toggleSkillRequired(skillId: string) {
    setExtrasDirty(true);
    setSelectedSkills((prev) =>
      prev.map((s) => (s.skillId === skillId ? { ...s, isRequired: !s.isRequired } : s)),
    );
  }

  async function onSubmit(values: CreateJobInput) {
    const payload: CreateJobInput = {
      workMode: values.workMode,
      isPaid: Boolean(values.isPaid),
      salaryMin: values.isPaid && values.salaryMin != null ? Number(values.salaryMin) : null,
      salaryMax: values.isPaid && values.salaryMax != null ? Number(values.salaryMax) : null,
      currency: values.currency,
      locationId: values.locationId || null,
      positionId: values.positionId || null,
      address: values.address?.trim() || null,
      quantity: Number(values.quantity) || 1,
      expiresAt: expiresLocal ? new Date(expiresLocal).toISOString() : null,
      skills: selectedSkills,
      translations: {
        vi: {
          title: values.translations.vi.title.trim(),
          description: values.translations.vi.description?.trim() || null,
          requirements: values.translations.vi.requirements?.trim() || null,
          benefits: values.translations.vi.benefits?.trim() || null,
        },
        en:
          includeEnglish && values.translations.en
            ? {
                title: values.translations.en.title.trim(),
                description: values.translations.en.description?.trim() || null,
                requirements: values.translations.en.requirements?.trim() || null,
                benefits: values.translations.en.benefits?.trim() || null,
              }
            : null,
      },
    };

    const res = job
      ? await updateRecruiterJobAction(locale, job.id, payload)
      : await createRecruiterJobAction(locale, payload);

    if (!res.ok || !res.data) {
      if (res.error?.details) {
        for (const detail of res.error.details) {
          setError(detail.field as keyof CreateJobInput, { message: detail.message });
        }
      }
      toast.error(res.error?.message ?? 'Error');
      return;
    }

    toast.success(msg.jobs.toasts.saved);
    // Đã lưu: lấy giá trị hiện tại làm mốc "không đổi" để hết cảnh báo rời trang.
    reset(getValues());
    setExtrasDirty(false);
    if (!job) {
      router.push(`/${locale}/recruiter/jobs/${res.data.id}/edit`);
    }
  }

  async function handlePublish() {
    if (!job) return;
    setTransitionBusy(true);
    const res = await publishRecruiterJobAction(locale, job.id);
    setTransitionBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    toast.success(msg.jobs.toasts.published);
  }

  async function handleClose() {
    if (!job) return;
    setTransitionBusy(true);
    const res = await closeRecruiterJobAction(locale, job.id);
    setTransitionBusy(false);
    setCloseConfirmOpen(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    toast.success(msg.jobs.toasts.closed);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{job ? msg.jobs.edit : msg.jobs.create}</h1>
          {job && (
            <StatusBadge
              status={job.status}
              label={msg.statuses[job.status as keyof typeof msg.statuses]}
            />
          )}
          {job?.isHidden && <Badge tone="danger">{msg.jobs.hiddenBadge}</Badge>}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-pressed={previewMode}
            onClick={() => setPreviewMode((prev) => !prev)}
          >
            {previewMode ? msg.jobs.actions.backToEdit : msg.jobs.actions.preview}
          </Button>
          {job && job.status === JobStatus.DRAFT && (
            <Button
              size="sm"
              loading={transitionBusy}
              disabled={blockers.length > 0 || Boolean(salaryOrderError)}
              onClick={handlePublish}
            >
              {msg.jobs.actions.publish}
            </Button>
          )}
          {job && job.status === JobStatus.PUBLISHED && (
            <Button
              variant="outline"
              size="sm"
              loading={transitionBusy}
              onClick={() => setCloseConfirmOpen(true)}
            >
              {msg.jobs.actions.close}
            </Button>
          )}
        </div>
      </div>

      {job?.isHidden && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100"
        >
          <p className="font-semibold">{msg.jobs.hiddenNotice}</p>
          {job.hiddenReason && (
            <p className="mt-1">
              <strong>{msg.jobs.hiddenReasonLabel}:</strong> {job.hiddenReason}
            </p>
          )}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold">{msg.jobs.publishChecklistTitle}</h2>
        <ul className="mt-2 space-y-1 text-xs">
          <li
            className={
              blockers.some((b) => b.field === 'translations.vi')
                ? 'text-amber-600'
                : 'text-green-700'
            }
          >
            • {msg.jobs.checkVi}
          </li>
          <li
            className={
              blockers.some((b) => b.field === 'expiresAt') ? 'text-amber-600' : 'text-green-700'
            }
          >
            • {msg.jobs.checkExpires}
          </li>
          <li
            className={
              blockers.some((b) => b.field === 'skills') ? 'text-amber-600' : 'text-green-700'
            }
          >
            • {msg.jobs.checkSkills}
          </li>
        </ul>
      </div>

      {previewMode ? (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold">{title || '—'}</h2>
          <MarkdownPreview content={preview?.description} />
          <MarkdownPreview content={preview?.requirements} />
          <MarkdownPreview content={preview?.benefits} />
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="workMode"
              control={control}
              render={({ field }) => (
                <Select
                  label={msg.jobs.workMode}
                  options={workModes.map((mode) => ({
                    value: mode.code,
                    label: mode.name,
                  }))}
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={() => field.onBlur()}
                  ref={field.ref}
                  error={errors.workMode?.message}
                />
              )}
            />
            <Input
              label={msg.jobs.quantity}
              type="number"
              min={1}
              max={100}
              error={errors.quantity?.message}
              {...register('quantity', { valueAsNumber: true })}
            />
            <Controller
              name="locationId"
              control={control}
              render={({ field }) => (
                <Select
                  label={msg.company.location}
                  placeholder="-"
                  options={locations.map((loc) => ({ value: loc.id, label: loc.name }))}
                  value={field.value ?? ''}
                  onValueChange={(value) => field.onChange(value || null)}
                  onBlur={() => field.onBlur()}
                  ref={field.ref}
                  error={errors.locationId?.message}
                />
              )}
            />
            <DateTimePicker
              label={msg.jobs.expiresAt}
              value={expiresLocal}
              onChange={(value) => {
                setExpiresLocal(value);
                setExtrasDirty(true);
              }}
              locale={locale}
              minDate={minDeadline}
              error={errors.expiresAt?.message}
            />
            <Controller
              name="positionId"
              control={control}
              render={({ field }) => (
                <Select
                  label={msg.jobs.position}
                  hint={msg.jobs.positionHint}
                  placeholder="-"
                  options={positions.map((position) => ({
                    value: position.id,
                    label: position.name,
                  }))}
                  value={field.value ?? ''}
                  onValueChange={(value) => field.onChange(value || null)}
                  onBlur={() => field.onBlur()}
                  ref={field.ref}
                  error={errors.positionId?.message}
                />
              )}
            />
          </div>

          <Input
            label={msg.company.address}
            error={errors.address?.message}
            {...register('address')}
          />

          <div className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <Checkbox label={msg.jobs.isPaid} {...register('isPaid')} />
            {isPaid && (
              <div className="grid gap-4 sm:grid-cols-3">
                <Controller
                  name="salaryMin"
                  control={control}
                  render={({ field }) => (
                    <Input
                      label={msg.jobs.salaryMin}
                      inputMode="numeric"
                      placeholder={msg.jobs.salaryHint}
                      value={formatMoney(field.value, locale)}
                      onChange={(event) => field.onChange(parseMoney(event.target.value))}
                      onBlur={field.onBlur}
                      name={field.name}
                      error={errors.salaryMin?.message}
                    />
                  )}
                />
                <Controller
                  name="salaryMax"
                  control={control}
                  render={({ field }) => (
                    <Input
                      label={msg.jobs.salaryMax}
                      inputMode="numeric"
                      placeholder={msg.jobs.salaryHint}
                      value={formatMoney(field.value, locale)}
                      onChange={(event) => field.onChange(parseMoney(event.target.value))}
                      onBlur={field.onBlur}
                      name={field.name}
                      error={salaryOrderError ?? errors.salaryMax?.message}
                    />
                  )}
                />
                <Controller
                  name="currency"
                  control={control}
                  render={({ field }) => (
                    <Select
                      label={msg.jobs.currency}
                      options={CURRENCIES.map((c) => ({ value: c, label: c }))}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={() => field.onBlur()}
                      ref={field.ref}
                    />
                  )}
                />
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <p className="text-sm font-semibold">
              {msg.jobs.skills} ({selectedSkills.length}/{JOB_SKILLS_MAX})
            </p>
            <div className="flex flex-wrap gap-2">
              <Select
                label={locale === 'vi' ? 'Lĩnh vực kỹ năng' : 'Skill industry'}
                placeholder={locale === 'vi' ? 'Tất cả lĩnh vực' : 'All industries'}
                value={skillIndustry}
                onValueChange={setSkillIndustry}
                options={industries.map((industry) => ({
                  value: industry.id,
                  label: industry.name,
                }))}
              />
              {skillsCatalog
                .filter(
                  (skill) =>
                    !skillIndustry ||
                    skill.industryId === skillIndustry ||
                    selectedSkills.some((selected) => selected.skillId === skill.id),
                )
                .map((skill) => {
                  const chosen = selectedSkills.find((s) => s.skillId === skill.id);
                  return (
                    <div key={skill.id} className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        aria-pressed={Boolean(chosen)}
                        onClick={() => toggleSkill(skill.id)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                          chosen
                            ? 'border-[#0f5d4e] bg-[#ecf3ef] text-[#0f5d4e]'
                            : 'border-[#e1e9e5] bg-white text-[#172c29]'
                        }`}
                      >
                        {skill.name}
                      </button>
                      {chosen && (
                        <button
                          type="button"
                          onClick={() => toggleSkillRequired(skill.id)}
                          className="rounded border border-slate-300 px-1.5 py-0.5 text-[11px] dark:border-slate-700"
                        >
                          {chosen.isRequired ? msg.jobs.requiredSkill : msg.jobs.preferredSkill}
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          <fieldset className="space-y-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <legend className="px-2 text-sm font-semibold">{msg.company.viSection}</legend>
            <Input
              label={msg.jobs.fields.titleVi}
              error={errors.translations?.vi?.title?.message}
              {...register('translations.vi.title')}
            />
            <Textarea
              label={msg.jobs.fields.description}
              rows={5}
              error={errors.translations?.vi?.description?.message}
              {...register('translations.vi.description')}
            />
            <Textarea
              label={msg.jobs.fields.requirements}
              rows={4}
              error={errors.translations?.vi?.requirements?.message}
              {...register('translations.vi.requirements')}
            />
            <Textarea
              label={msg.jobs.fields.benefits}
              rows={3}
              error={errors.translations?.vi?.benefits?.message}
              {...register('translations.vi.benefits')}
            />
          </fieldset>

          <div className="space-y-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <Checkbox
              label={msg.company.includeEnglish}
              checked={includeEnglish}
              onChange={(event) => setIncludeEnglish(event.target.checked)}
            />
            {includeEnglish && (
              <div className="space-y-4 pt-2">
                <Input
                  label={msg.jobs.fields.titleEn}
                  error={errors.translations?.en?.title?.message}
                  {...register('translations.en.title')}
                />
                <Textarea
                  label={msg.jobs.fields.descriptionEn}
                  rows={5}
                  error={errors.translations?.en?.description?.message}
                  {...register('translations.en.description')}
                />
                <Textarea
                  label={msg.jobs.fields.requirementsEn}
                  rows={4}
                  error={errors.translations?.en?.requirements?.message}
                  {...register('translations.en.requirements')}
                />
                <Textarea
                  label={msg.jobs.fields.benefitsEn}
                  rows={3}
                  error={errors.translations?.en?.benefits?.message}
                  {...register('translations.en.benefits')}
                />
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={isSubmitting} disabled={Boolean(salaryOrderError)}>
              {job && job.status !== JobStatus.DRAFT
                ? msg.jobs.actions.saveChanges
                : msg.jobs.actions.saveDraft}
            </Button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={closeConfirmOpen}
        title={msg.jobs.closeConfirmTitle}
        description={msg.jobs.closeConfirmDesc.replace('{title}', title || '—')}
        confirmLabel={msg.jobs.actions.close}
        cancelLabel={locale === 'en' ? 'Cancel' : 'Huỷ'}
        destructive
        loading={transitionBusy}
        onCancel={() => setCloseConfirmOpen(false)}
        onConfirm={() => void handleClose()}
      />
    </div>
  );
}
