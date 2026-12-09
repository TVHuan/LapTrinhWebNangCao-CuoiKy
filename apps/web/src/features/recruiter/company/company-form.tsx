'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useSyncExternalStore } from 'react';
import { useDraftStorage } from '@/hooks/use-draft-storage';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { COMPANY_SIZES, companyInfoSchema } from '@ltwnc/shared';
import { CompanyStatus } from '@ltwnc/shared/client';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { FileUpload } from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { Textarea } from '@/components/ui/textarea';
import enRecruiter from '@/messages/en/recruiter.json';
import enUi from '@/messages/en/ui.json';
import viRecruiter from '@/messages/vi/recruiter.json';
import viUi from '@/messages/vi/ui.json';

import { updateRecruiterCompanyAction, uploadCompanyLogoAction } from './actions';

import type {
  CompanyInfoInput,
  IndustryItem,
  Locale,
  LocationItem,
  RecruiterCompany,
} from '@ltwnc/shared';

export interface CompanyFormProps {
  locale: Locale;
  company: RecruiterCompany;
  industries: IndustryItem[];
  locations: LocationItem[];
}

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

function ReadyCompanyForm({ locale, company, industries, locations }: CompanyFormProps) {
  const t = (locale === 'en' ? enRecruiter : viRecruiter).company;
  const statuses = (locale === 'en' ? enRecruiter : viRecruiter).statuses;
  const ui = locale === 'en' ? enUi : viUi;

  const hadEnglish = Boolean(company.translations.en);
  const draftKey = `recruiter_company_draft_${company.id}`;
  const [restored] = useState<CompanyInfoInput | null>(() => {
    if (company.status === CompanyStatus.APPROVED) return null;
    try {
      const parsed = JSON.parse(
        localStorage.getItem(draftKey) ?? 'null',
      ) as CompanyInfoInput | null;
      return parsed && typeof parsed.translations?.vi?.name === 'string'
        ? { ...parsed, website: parsed.website?.trim() || null }
        : null;
    } catch {
      return null;
    }
  });
  const [includeEnglish, setIncludeEnglish] = useState(
    restored ? Boolean(restored.translations.en) : hadEnglish,
  );
  const [logoUrl, setLogoUrl] = useState(company.logoUrl);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [confirmDropEnglishOpen, setConfirmDropEnglishOpen] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState<CompanyInfoInput | null>(null);
  const [hasLocalDraft, setHasLocalDraft] = useState(Boolean(restored));

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CompanyInfoInput>({
    resolver: zodResolver(companyInfoSchema),
    values: restored ?? undefined,
    resetOptions: { keepDefaultValues: true },
    defaultValues: {
      website: company.website ?? '',
      size: company.size ?? undefined,
      industryId: company.industryId ?? undefined,
      locationId: company.locationId ?? undefined,
      address: company.address ?? '',
      translations: {
        vi: {
          name: company.translations.vi.name,
          description: company.translations.vi.description ?? '',
        },
        en: company.translations.en
          ? {
              name: company.translations.en.name,
              description: company.translations.en.description ?? '',
            }
          : null,
      },
    },
  });

  const watched = useWatch({ control });
  useDraftStorage(draftKey, watched, company.status !== CompanyStatus.APPROVED && isDirty);

  async function submitToServer(payload: CompanyInfoInput) {
    const res = await updateRecruiterCompanyAction(locale, payload);
    if (!res.ok) {
      if (res.error?.details) {
        for (const detail of res.error.details) {
          setError(detail.field as keyof CompanyInfoInput, { message: detail.message });
        }
      }
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // Ignore
    }
    setHasLocalDraft(false);
    reset(payloadToFormValues(payload));
    toast.success(t.saved);
  }

  function normalizePayload(values: CompanyInfoInput): CompanyInfoInput {
    return {
      website: values.website ? values.website.trim() : null,
      size: values.size || null,
      industryId: values.industryId || null,
      locationId: values.locationId || null,
      address: values.address ? values.address.trim() : null,
      translations: {
        vi: {
          name: values.translations.vi.name.trim(),
          description: values.translations.vi.description?.trim() || undefined,
        },
        en:
          includeEnglish && values.translations.en
            ? {
                name: values.translations.en.name.trim(),
                description: values.translations.en.description?.trim() || undefined,
              }
            : null,
      },
    };
  }

  async function onSubmit(values: CompanyInfoInput) {
    const payload = normalizePayload(values);
    if (hadEnglish && !includeEnglish) {
      setPendingSubmit(payload);
      setConfirmDropEnglishOpen(true);
      return;
    }
    await submitToServer(payload);
  }

  async function handleLogoSelect(file: File) {
    setUploadingLogo(true);
    const formData = new FormData();
    formData.set('file', file);
    const res = await uploadCompanyLogoAction(locale, formData);
    setUploadingLogo(false);
    if (!res.ok || !res.data) {
      toast.error(res.error?.message ?? 'Upload failed');
      return;
    }
    setLogoUrl(res.data.logoUrl);
    toast.success(t.logoUploaded);
  }

  const bannerTone =
    company.status === CompanyStatus.APPROVED
      ? 'border-green-300 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/40 dark:text-green-100'
      : company.status === CompanyStatus.REJECTED
        ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100'
        : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100';

  const bannerText =
    company.status === CompanyStatus.APPROVED
      ? t.statusApproved
      : company.status === CompanyStatus.REJECTED
        ? t.statusRejected
        : t.statusPending;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <StatusBadge
          status={company.status}
          label={statuses[company.status as keyof typeof statuses]}
        />
      </div>

      <div role="status" className={`rounded-xl border p-4 text-sm ${bannerTone}`}>
        <p className="font-medium">{bannerText}</p>
        {company.status === CompanyStatus.REJECTED && company.rejectReason && (
          <p className="mt-1">
            <strong>{t.rejectReasonLabel}:</strong> {company.rejectReason}
          </p>
        )}
      </div>

      {hasLocalDraft && company.status !== CompanyStatus.APPROVED && (
        <p className="rounded-lg border border-[#bcd3c9] bg-[#ecf3ef] px-4 py-2 text-xs text-[#0f5d4e]">
          {t.localDraftNotice}
        </p>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-4">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={company.translations.vi.name}
              className="h-16 w-16 rounded-lg border object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-lg border bg-slate-100 text-xs text-slate-500 dark:bg-slate-800">
              Logo
            </div>
          )}
          <div className="flex-1">
            <FileUpload
              label={t.logoLabel}
              accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
              maxSizeBytes={MAX_LOGO_BYTES}
              messages={{ tooLarge: ui.fileTooLarge, wrongType: ui.fileWrongType }}
              disabled={uploadingLogo}
              onSelect={handleLogoSelect}
            />
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t.website}
            type="url"
            placeholder="https://example.com"
            error={errors.website?.message}
            {...register('website', {
              setValueAs: (value: unknown) =>
                typeof value === 'string' ? value.trim() || null : null,
            })}
          />
          <Controller
            name="size"
            control={control}
            render={({ field }) => (
              <Select
                label={t.size}
                placeholder="-"
                options={COMPANY_SIZES.map((s) => ({ value: s, label: s }))}
                value={field.value ?? ''}
                onValueChange={(value) => field.onChange(value || null)}
                onBlur={() => field.onBlur()}
                ref={field.ref}
                error={errors.size?.message}
              />
            )}
          />
          <Controller
            name="industryId"
            control={control}
            render={({ field }) => (
              <Select
                label={t.industry}
                placeholder="-"
                options={industries.map((item) => ({ value: item.id, label: item.name }))}
                value={field.value ?? ''}
                onValueChange={(value) => field.onChange(value || null)}
                onBlur={() => field.onBlur()}
                ref={field.ref}
                error={errors.industryId?.message}
              />
            )}
          />
          <Controller
            name="locationId"
            control={control}
            render={({ field }) => (
              <Select
                label={t.location}
                placeholder="-"
                options={locations.map((item) => ({ value: item.id, label: item.name }))}
                value={field.value ?? ''}
                onValueChange={(value) => field.onChange(value || null)}
                onBlur={() => field.onBlur()}
                ref={field.ref}
                error={errors.locationId?.message}
              />
            )}
          />
        </div>

        <Input label={t.address} error={errors.address?.message} {...register('address')} />

        <fieldset className="space-y-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
          <legend className="px-2 text-sm font-semibold">{t.viSection}</legend>
          <Input
            label={t.name}
            error={errors.translations?.vi?.name?.message}
            {...register('translations.vi.name')}
          />
          <Textarea
            label={t.description}
            rows={5}
            error={errors.translations?.vi?.description?.message}
            {...register('translations.vi.description')}
          />
        </fieldset>

        <div className="space-y-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
          <Checkbox
            label={t.includeEnglish}
            checked={includeEnglish}
            onChange={(event) => setIncludeEnglish(event.target.checked)}
          />

          {includeEnglish && (
            <div className="space-y-4 pt-2">
              <Input
                label={t.name}
                error={errors.translations?.en?.name?.message}
                {...register('translations.en.name')}
              />
              <Textarea
                label={t.description}
                rows={5}
                error={errors.translations?.en?.description?.message}
                {...register('translations.en.description')}
              />
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={isSubmitting}>
            {isSubmitting ? ui.saving : ui.save}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmDropEnglishOpen}
        title={t.confirmDropEnglishTitle}
        description={t.confirmDropEnglishDesc}
        confirmLabel={ui.confirm}
        cancelLabel={ui.cancel}
        destructive
        onCancel={() => {
          setConfirmDropEnglishOpen(false);
          setPendingSubmit(null);
        }}
        onConfirm={async () => {
          setConfirmDropEnglishOpen(false);
          if (pendingSubmit) {
            await submitToServer(pendingSubmit);
            setPendingSubmit(null);
          }
        }}
      />
    </div>
  );
}

/** Maps the normalized payload back to form values so the saved state becomes the new baseline. */
function payloadToFormValues(payload: CompanyInfoInput): CompanyInfoInput {
  return {
    ...payload,
    website: payload.website ?? '',
    size: payload.size ?? undefined,
    industryId: payload.industryId ?? undefined,
    locationId: payload.locationId ?? undefined,
    address: payload.address ?? '',
    translations: {
      vi: { ...payload.translations.vi, description: payload.translations.vi.description ?? '' },
      en: payload.translations.en
        ? { ...payload.translations.en, description: payload.translations.en.description ?? '' }
        : null,
    },
  };
}

const subscribeReady = () => () => {};
export function CompanyForm(props: CompanyFormProps) {
  const ready = useSyncExternalStore(
    subscribeReady,
    () => true,
    () => false,
  );
  return ready ? (
    <ReadyCompanyForm key={props.company.id} {...props} />
  ) : (
    <p role="status">Đang tải / Loading…</p>
  );
}
