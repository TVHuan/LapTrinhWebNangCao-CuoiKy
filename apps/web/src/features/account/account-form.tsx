'use client';
import { useActionState, useRef, useState, useEffect, useId } from 'react';
import type { AuthUser } from '@ltwnc/shared';
import { updateAccount } from './actions';
import type { Locale } from '@/lib/routes';
import { dictionary } from '@/i18n/config';
import { validateAvatar } from './validation';
import Image from 'next/image';
import { UserAvatar } from './user-avatar';
import type { MutationState } from '@/features/candidate/actions';
export function AccountForm({
  locale,
  kind,
  user,
}: {
  locale: Locale;
  kind: 'profile' | 'avatar' | 'password' | 'logout-all';
  user: AuthUser;
}) {
  const [clientError, setClientError] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string>();
  const allowAvatarReset = useRef(false);
  const [profileValues, setProfileValues] = useState({
    name: user.name,
    preferredLocale: user.preferredLocale,
  });
  const prefix = useId();
  const [state, action, pending] = useActionState<MutationState, FormData>(
      async (previous, data) => {
        allowAvatarReset.current = false;
        const result = await updateAccount(locale, kind, previous, data);
        allowAvatarReset.current = !!result.success;
        return result;
      },
      {},
    ),
    t = dictionary(locale),
    vi = locale === 'vi',
    dialog = useRef<HTMLDialogElement>(null),
    form = useRef<HTMLFormElement>(null),
    confirmed = useRef(false);
  useEffect(
    () => () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    },
    [avatarPreview],
  );
  useEffect(() => {
    if (state.error && !pending)
      (
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
        form.current?.querySelector<HTMLElement>('[role="alert"]')
      )?.focus();
  }, [state, pending]);
  const fieldError = (name: string) =>
    state.fields?.[name] ? (
      <span className="field-error" id={`${prefix}-${name}-error`}>
        {state.fields[name]}
      </span>
    ) : null;
  return (
    <>
      <form
        action={action}
        onReset={(event) => {
          if (kind === 'profile' || (kind === 'avatar' && !allowAvatarReset.current))
            event.preventDefault();
          else if (kind === 'avatar') setAvatarPreview(undefined);
        }}
        ref={form}
        onSubmit={(e) => {
          if (kind === 'avatar') {
            const input = form.current?.querySelector<HTMLInputElement>('input[type="file"]');
            const file = input?.files?.[0],
              error = file ? validateAvatar(file, locale) : null;
            if (error) {
              e.preventDefault();
              setClientError(error);
              input?.focus();
              return;
            }
            setClientError('');
          }
          if (kind === 'logout-all' && !confirmed.current) {
            e.preventDefault();
            dialog.current?.showModal();
          }
          confirmed.current = false;
        }}
      >
        <fieldset className="profile-fields" disabled={pending} aria-busy={pending}>
          {clientError && (
            <div className="feedback error" role="alert" tabIndex={-1}>
              {clientError}
            </div>
          )}
          {state.error && (
            <div className="feedback error" role="alert" tabIndex={-1}>
              {state.error}
            </div>
          )}
          {state.success && (
            <div className="feedback" role="status">
              {state.success}
            </div>
          )}
          {kind === 'profile' && (
            <>
              <label className="field">
                <span id={`${prefix}-name-label`}> {t.name} </span>
                <input
                  name="name"
                  aria-labelledby={`${prefix}-name-label`}
                  aria-invalid={!!state.fields?.name}
                  aria-describedby={state.fields?.name ? `${prefix}-name-error` : undefined}
                  value={profileValues.name}
                  onChange={(event) =>
                    setProfileValues((current) => ({ ...current, name: event.target.value }))
                  }
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                />
                {fieldError('name')}
              </label>
              <label className="field">
                <span id={`${prefix}-preferredLocale-label`}>
                  {' '}
                  {vi ? 'Ngôn ngữ email và thông báo' : 'Email and notification language'}{' '}
                </span>
                <select
                  name="preferredLocale"
                  aria-labelledby={`${prefix}-preferredLocale-label`}
                  aria-invalid={!!state.fields?.preferredLocale}
                  aria-describedby={
                    state.fields?.preferredLocale ? `${prefix}-preferredLocale-error` : undefined
                  }
                  value={profileValues.preferredLocale}
                  onChange={(event) =>
                    setProfileValues((current) => ({
                      ...current,
                      preferredLocale: event.target.value as AuthUser['preferredLocale'],
                    }))
                  }
                >
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                </select>
                {fieldError('preferredLocale')}
              </label>
              <label className="field">
                Email
                <input value={user.email} readOnly disabled />
              </label>
            </>
          )}
          {kind === 'avatar' && (
            <>
              <div className="avatar-preview">
                {avatarPreview ? (
                  <Image
                    src={avatarPreview}
                    width={72}
                    height={72}
                    alt={vi ? 'Ảnh đang chọn, chưa lưu' : 'Selected picture, not yet saved'}
                    unoptimized
                  />
                ) : (
                  <UserAvatar
                    url={user.avatarUrl}
                    name={user.name}
                    size={72}
                    label={vi ? 'Ảnh đại diện hiện tại' : 'Current avatar'}
                  />
                )}
                <p className="text-sm">
                  {avatarPreview
                    ? vi
                      ? 'Xem trước · Chưa lưu'
                      : 'Preview · Not saved yet'
                    : vi
                      ? 'Ảnh đại diện trên tài khoản'
                      : 'Your saved profile picture'}
                </p>
              </div>
              <label className="field">
                <span id={`${prefix}-file-label`}> {vi ? 'Ảnh đại diện' : 'Avatar'} </span>
                <input
                  type="file"
                  name="file"
                  aria-labelledby={`${prefix}-file-label`}
                  aria-invalid={!!state.fields?.file}
                  aria-describedby={state.fields?.file ? `${prefix}-file-error` : undefined}
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    const error = file ? validateAvatar(file, locale) : null;
                    setClientError(error ?? '');
                    setAvatarPreview(file && !error ? URL.createObjectURL(file) : undefined);
                  }}
                  required
                />
                <small>JPG, PNG, WebP · ≤ 2 MB</small>
                {fieldError('file')}
              </label>
            </>
          )}
          {kind === 'password' && (
            <>
              <label className="field">
                <span id={`${prefix}-currentPassword-label`}>
                  {' '}
                  {vi ? 'Mật khẩu hiện tại' : 'Current password'}{' '}
                </span>
                <input
                  type="password"
                  name="currentPassword"
                  aria-labelledby={`${prefix}-currentPassword-label`}
                  aria-invalid={!!state.fields?.currentPassword}
                  aria-describedby={
                    state.fields?.currentPassword ? `${prefix}-currentPassword-error` : undefined
                  }
                  autoComplete="current-password"
                  maxLength={128}
                />
                {fieldError('currentPassword')}
                <small>
                  {vi
                    ? 'Tài khoản chỉ đăng nhập Google: để trống khi đặt mật khẩu lần đầu.'
                    : 'Google-only account: leave blank when setting a password for the first time.'}
                </small>
              </label>
              <label className="field">
                <span id={`${prefix}-newPassword-label`}>
                  {' '}
                  {vi ? 'Mật khẩu mới' : 'New password'}{' '}
                </span>
                <input
                  type="password"
                  name="newPassword"
                  aria-labelledby={`${prefix}-newPassword-label`}
                  aria-invalid={!!state.fields?.newPassword}
                  aria-describedby={
                    state.fields?.newPassword ? `${prefix}-newPassword-error` : undefined
                  }
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                />
                {fieldError('newPassword')}
                <small>
                  {vi
                    ? 'Ít nhất 8 ký tự, gồm chữ và số. Những thiết bị khác sẽ bị đăng xuất.'
                    : 'At least 8 characters, including a letter and a number. Other devices will be signed out.'}
                </small>
              </label>
            </>
          )}
          <button
            className={`btn ${kind === 'logout-all' ? 'btn-danger' : 'btn-primary'}`}
            disabled={pending}
          >
            {pending
              ? t.pending
              : kind === 'logout-all'
                ? vi
                  ? 'Đăng xuất mọi thiết bị'
                  : 'Sign out all devices'
                : t.save}
          </button>
        </fieldset>
      </form>
      {kind === 'logout-all' && (
        <dialog
          className="confirm-dialog"
          ref={dialog}
          aria-label={vi ? 'Đăng xuất mọi thiết bị' : 'Sign out all devices'}
        >
          <h2>{vi ? 'Đăng xuất mọi thiết bị?' : 'Sign out all devices?'}</h2>
          <p>
            {vi
              ? 'Bạn sẽ cần đăng nhập lại trên cả thiết bị hiện tại.'
              : 'You will need to sign in again, including on this device.'}
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-outline"
              autoFocus
              onClick={() => dialog.current?.close()}
            >
              {t.cancel}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                confirmed.current = true;
                dialog.current?.close();
                form.current?.requestSubmit();
              }}
            >
              {t.confirm}
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
