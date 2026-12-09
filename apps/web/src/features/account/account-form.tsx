'use client';
import { useActionState, useRef, useState, useEffect, useId } from 'react';
import type { AuthUser } from '@ltwnc/shared';
import { updateAccount } from './actions';
import type { Locale } from '@/lib/routes';
import { dictionary } from '@/i18n/config';
import { validateAvatar } from './validation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { FileInput } from '@/components/ui/file-input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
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
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string>();
  const allowAvatarReset = useRef(false);
  const [profileValues, setProfileValues] = useState({
    name: user.name,
    preferredLocale: user.preferredLocale,
  });
  const prefix = useId();
  const searchParams = useSearchParams();
  const passwordChanged = kind === 'password' && searchParams.get('passwordChanged') === '1';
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
          // Mật khẩu: thành công thì đã chuyển trang; lỗi thì giữ nguyên để người dùng sửa, không phải gõ lại.
          if (
            kind === 'profile' ||
            kind === 'password' ||
            (kind === 'avatar' && !allowAvatarReset.current)
          )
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
            setConfirmOpen(true);
            return;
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
          {(state.success || (passwordChanged && !state.error)) && (
            <div className="feedback" role="status">
              {state.success ??
                (vi
                  ? 'Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.'
                  : 'Password changed. Other devices have been signed out.')}
            </div>
          )}
          {kind === 'profile' && (
            <>
              <label className="field">
                <span id={`${prefix}-name-label`}> {t.name} </span>
                <Input
                  id={`${prefix}-name`}
                  name="name"
                  placeholder={vi ? 'Nhập họ và tên của bạn' : 'Enter your full name'}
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
              <div className="field">
                <Select
                  id={`${prefix}-preferredLocale`}
                  name="preferredLocale"
                  label={vi ? 'Ngôn ngữ email và thông báo' : 'Email and notification language'}
                  value={profileValues.preferredLocale}
                  onValueChange={(value) =>
                    setProfileValues((current) => ({
                      ...current,
                      preferredLocale: value as AuthUser['preferredLocale'],
                    }))
                  }
                  options={[
                    { value: 'vi', label: 'Tiếng Việt' },
                    { value: 'en', label: 'English' },
                  ]}
                  error={state.fields?.preferredLocale}
                />
              </div>
              <label className="field">
                Email
                <Input value={user.email} readOnly disabled />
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
              <div className="field">
                <FileInput
                  id={`${prefix}-file`}
                  name="file"
                  locale={locale}
                  label={vi ? 'Ảnh đại diện' : 'Avatar'}
                  accept="image/jpeg,image/png,image/webp"
                  hint="JPG, PNG, WebP · ≤ 2 MB"
                  error={state.fields?.file}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    const error = file ? validateAvatar(file, locale) : null;
                    setClientError(error ?? '');
                    setAvatarPreview(file && !error ? URL.createObjectURL(file) : undefined);
                  }}
                  required
                />
              </div>
            </>
          )}
          {kind === 'password' && (
            <>
              <label className="field">
                <span id={`${prefix}-currentPassword-label`}>
                  {' '}
                  {vi ? 'Mật khẩu hiện tại' : 'Current password'}{' '}
                </span>
                <Input
                  id={`${prefix}-currentPassword`}
                  type="password"
                  name="currentPassword"
                  placeholder={vi ? 'Nhập mật khẩu hiện tại' : 'Enter current password'}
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
                <Input
                  id={`${prefix}-newPassword`}
                  type="password"
                  name="newPassword"
                  placeholder={
                    vi
                      ? 'Nhập mật khẩu mới (ít nhất 8 ký tự)'
                      : 'Enter new password (at least 8 characters)'
                  }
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
          <Button
            type="submit"
            variant={kind === 'logout-all' ? 'danger' : 'primary'}
            loading={pending}
          >
            {pending
              ? t.pending
              : kind === 'logout-all'
                ? vi
                  ? 'Đăng xuất mọi thiết bị'
                  : 'Sign out all devices'
                : t.save}
          </Button>
        </fieldset>
      </form>
      {kind === 'logout-all' && (
        <ConfirmDialog
          open={confirmOpen}
          title={vi ? 'Đăng xuất mọi thiết bị?' : 'Sign out all devices?'}
          description={
            vi
              ? 'Bạn sẽ cần đăng nhập lại trên cả thiết bị hiện tại.'
              : 'You will need to sign in again, including on this device.'
          }
          confirmLabel={t.confirm}
          cancelLabel={t.cancel}
          destructive
          loading={pending}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            confirmed.current = true;
            setConfirmOpen(false);
            form.current?.requestSubmit();
          }}
        />
      )}
    </>
  );
}
