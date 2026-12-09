'use client';
import Link from 'next/link';
import { useActionState, useEffect, useId, useRef } from 'react';
import { MailCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  requestPasswordReset,
  resetPassword,
  type PasswordResetState,
} from '@/features/auth/password-reset-actions';
import type { Locale } from '@/lib/routes';

function useFocusError(state: PasswordResetState, pending: boolean) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!pending && (state.error || state.fields))
      (
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
        form.current?.querySelector<HTMLElement>('[role="alert"]')
      )?.focus();
  }, [state, pending]);
  return form;
}

export function ForgotPasswordForm({ locale }: { locale: Locale }) {
  const vi = locale === 'vi';
  const prefix = useId();
  const [state, action, pending] = useActionState(requestPasswordReset.bind(null, locale), {});
  const form = useFocusError(state, pending);

  if (state.sent)
    return (
      <div className="feedback reset-sent" role="status">
        <MailCheck aria-hidden size={20} className="shrink-0" />
        <div>
          <p className="font-semibold">{vi ? 'Kiểm tra hộp thư của bạn' : 'Check your inbox'}</p>
          <p className="mt-1">
            {vi
              ? `Nếu ${state.email} đã đăng ký InternPath, bạn sẽ nhận được link đặt lại mật khẩu trong vài phút. Link có hiệu lực 30 phút.`
              : `If ${state.email} has an InternPath account, a reset link is on its way. The link is valid for 30 minutes.`}
          </p>
        </div>
      </div>
    );

  return (
    <form
      ref={form}
      action={action}
      noValidate
      // React 19 tự xoá form sau action; giữ lại giá trị để người dùng sửa lỗi.
      onReset={(event) => event.preventDefault()}
    >
      <fieldset className="profile-fields" disabled={pending} aria-busy={pending}>
        {state.error && (
          <div className="feedback error" role="alert" tabIndex={-1}>
            {state.error}
          </div>
        )}
        <label className="field">
          <span id={`${prefix}-email-label`}>Email</span>
          <Input
            type="email"
            name="email"
            aria-labelledby={`${prefix}-email-label`}
            aria-describedby={state.fields?.email ? `${prefix}-email-error` : undefined}
            aria-invalid={!!state.fields?.email}
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={255}
            autoFocus
          />
          {state.fields?.email && (
            <span className="field-error" id={`${prefix}-email-error`}>
              {state.fields.email}
            </span>
          )}
        </label>
        <button type="submit" className="btn btn-primary w-full">
          {pending
            ? vi
              ? 'Đang gửi...'
              : 'Sending...'
            : vi
              ? 'Gửi link đặt lại'
              : 'Send reset link'}
        </button>
      </fieldset>
    </form>
  );
}

export function ResetPasswordForm({ locale, token }: { locale: Locale; token: string }) {
  const vi = locale === 'vi';
  const prefix = useId();
  const [state, action, pending] = useActionState(resetPassword.bind(null, locale), {});
  const form = useFocusError(state, pending);
  return (
    <form
      ref={form}
      action={action}
      noValidate
      // React 19 tự xoá form sau action; giữ lại giá trị để người dùng sửa lỗi.
      onReset={(event) => event.preventDefault()}
    >
      <fieldset className="profile-fields" disabled={pending} aria-busy={pending}>
        <input type="hidden" name="token" value={token} />
        {state.error && (
          <div className="feedback error" role="alert" tabIndex={-1}>
            {state.error}{' '}
            <Link href={`/${locale}/forgot-password`} className="underline">
              {vi ? 'Gửi link mới' : 'Send a new link'}
            </Link>
          </div>
        )}
        {(['newPassword', 'confirmPassword'] as const).map((name) => (
          <label className="field" key={name}>
            <span id={`${prefix}-${name}-label`}>
              {name === 'newPassword'
                ? vi
                  ? 'Mật khẩu mới'
                  : 'New password'
                : vi
                  ? 'Nhập lại mật khẩu mới'
                  : 'Confirm new password'}
            </span>
            <Input
              type="password"
              name={name}
              aria-labelledby={`${prefix}-${name}-label`}
              aria-describedby={state.fields?.[name] ? `${prefix}-${name}-error` : undefined}
              aria-invalid={!!state.fields?.[name]}
              autoComplete="new-password"
              maxLength={128}
              autoFocus={name === 'newPassword'}
            />
            {name === 'newPassword' && (
              <small>
                {vi
                  ? 'Ít nhất 8 ký tự, gồm chữ và số.'
                  : 'At least 8 characters, with a letter and a number.'}
              </small>
            )}
            {state.fields?.[name] && (
              <span className="field-error" id={`${prefix}-${name}-error`}>
                {state.fields[name]}
              </span>
            )}
          </label>
        ))}
        <button type="submit" className="btn btn-primary w-full">
          {pending
            ? vi
              ? 'Đang lưu...'
              : 'Saving...'
            : vi
              ? 'Đặt mật khẩu mới'
              : 'Set new password'}
        </button>
      </fieldset>
    </form>
  );
}
