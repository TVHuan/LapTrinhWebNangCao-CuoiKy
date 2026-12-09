'use client';
import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { authenticate } from '@/features/auth/actions';
import { dictionary } from '@/i18n/config';
import { Input } from '@/components/ui/input';
import type { Locale } from '@/lib/routes';
export function AuthForm({
  locale,
  kind,
  returnTo,
  notice,
}: {
  locale: Locale;
  kind: 'login' | 'candidate' | 'recruiter';
  returnTo?: string;
  /** Thông báo từ URL (phiên hết hạn...). Ẩn khi đang gửi hoặc đã có lỗi mới để không chồng hai thông báo. */
  notice?: { tone: 'info' | 'error'; text: string };
}) {
  const form = useRef<HTMLFormElement>(null),
    prefix = useId();
  const [values, setValues] = useState({ name: '', email: '', companyName: '', website: '' });
  const [state, action, pending] = useActionState(authenticate.bind(null, locale, kind), {}),
    t = dictionary(locale),
    vi = locale === 'vi';
  useEffect(() => {
    if (!pending && (state.error || state.fields))
      (
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
        form.current?.querySelector<HTMLElement>('[role="alert"]')
      )?.focus();
  }, [state, pending]);
  return (
    <form ref={form} action={action} onReset={(event) => event.preventDefault()}>
      <fieldset className="profile-fields" disabled={pending} aria-busy={pending}>
        <input type="hidden" name="returnTo" value={returnTo ?? ''} />
        {notice && !state.error && !pending && (
          <div
            className={notice.tone === 'error' ? 'feedback error' : 'feedback'}
            role={notice.tone === 'error' ? 'alert' : 'status'}
          >
            {notice.text}
          </div>
        )}
        {state.error && (
          <div className="feedback error" role="alert" tabIndex={-1}>
            {state.error}
          </div>
        )}
        {kind !== 'login' && (
          <label className="field">
            <span id={`${prefix}-name-label`}> {t.name} </span>
            <Input
              name="name"
              placeholder={vi ? 'Nhập họ và tên của bạn' : 'Enter your full name'}
              aria-labelledby={`${prefix}-name-label`}
              aria-describedby={state.fields?.name ? `${prefix}-name-error` : undefined}
              value={values.name}
              onChange={(event) =>
                setValues((current) => ({ ...current, name: event.target.value }))
              }
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
              aria-invalid={!!state.fields?.name}
            />
            {state.fields?.name && (
              <span className="field-error" id={`${prefix}-name-error`}>
                {state.fields.name}
              </span>
            )}
          </label>
        )}
        <label className="field">
          <span id={`${prefix}-email-label`}>Email</span>
          <Input
            type="email"
            name="email"
            aria-labelledby={`${prefix}-email-label`}
            aria-describedby={state.fields?.email ? `${prefix}-email-error` : undefined}
            value={values.email}
            onChange={(event) =>
              setValues((current) => ({ ...current, email: event.target.value }))
            }
            required
            maxLength={255}
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={!!state.fields?.email}
          />
          {state.fields?.email && (
            <span className="field-error" id={`${prefix}-email-error`}>
              {state.fields.email}
            </span>
          )}
        </label>
        <label className="field">
          <span id={`${prefix}-password-label`}>{t.password}</span>
          <Input
            type="password"
            name="password"
            placeholder={vi ? 'Nhập mật khẩu' : 'Enter your password'}
            aria-labelledby={`${prefix}-password-label`}
            aria-describedby={state.fields?.password ? `${prefix}-password-error` : undefined}
            required
            minLength={kind === 'login' ? 1 : 8}
            maxLength={128}
            autoComplete={kind === 'login' ? 'current-password' : 'new-password'}
            aria-invalid={!!state.fields?.password}
          />
          {kind !== 'login' && (
            <small>
              {vi
                ? 'Ít nhất 8 ký tự, gồm chữ và số.'
                : 'At least 8 characters, including a letter and a number.'}
            </small>
          )}
          {state.fields?.password && (
            <span className="field-error" id={`${prefix}-password-error`}>
              {state.fields.password}
            </span>
          )}
        </label>
        {kind === 'recruiter' && (
          <>
            <label className="field">
              <span id={`${prefix}-companyName-label`}>
                {vi ? 'Tên công ty (tiếng Việt)' : 'Company name (Vietnamese)'}
              </span>
              <Input
                aria-invalid={!!state.fields?.companyName}
                name="companyName"
                placeholder={vi ? 'VD: Công ty Cổ phần Công nghệ ABC' : 'e.g. ABC Technology JSC'}
                aria-labelledby={`${prefix}-companyName-label`}
                aria-describedby={
                  state.fields?.companyName ? `${prefix}-companyName-error` : undefined
                }
                value={values.companyName}
                onChange={(event) =>
                  setValues((current) => ({ ...current, companyName: event.target.value }))
                }
                required
                minLength={2}
                maxLength={200}
              />
              {state.fields?.companyName && (
                <span className="field-error" id={`${prefix}-companyName-error`}>
                  {state.fields.companyName}
                </span>
              )}
            </label>
            <label className="field">
              <span id={`${prefix}-website-label`}>Website</span>
              <small>{t.optional}</small>
              <Input
                type="url"
                name="website"
                aria-labelledby={`${prefix}-website-label`}
                aria-invalid={!!state.fields?.website}
                aria-describedby={state.fields?.website ? `${prefix}-website-error` : undefined}
                value={values.website}
                onChange={(event) =>
                  setValues((current) => ({ ...current, website: event.target.value }))
                }
                placeholder="https://"
              />
              {state.fields?.website && (
                <span className="field-error" id={`${prefix}-website-error`}>
                  {state.fields.website}
                </span>
              )}
            </label>
            <p className="text-xs mb-5">
              {vi
                ? 'Sau đăng ký, công ty cần được duyệt trước khi tạo tin tuyển dụng.'
                : 'Your company needs approval before creating job postings.'}
            </p>
          </>
        )}
        <button className="btn btn-primary" disabled={pending} aria-busy={pending}>
          {pending ? t.pending : kind === 'login' ? t.login : t.register}
        </button>
      </fieldset>
    </form>
  );
}
