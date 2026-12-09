'use server';
import { redirect } from 'next/navigation';
import { forgotPasswordSchema, resetPasswordSchema } from '@ltwnc/shared';
import { apiVoid } from '@/lib/api/server';
import { ApiRequestError, errorMessage } from '@/lib/api/errors';
import type { Locale } from '@/lib/routes';

export type PasswordResetState = {
  error?: string;
  fields?: Record<string, string>;
  sent?: boolean;
  email?: string;
};

const tooMany = (locale: Locale) =>
  locale === 'vi'
    ? 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng đợi một phút rồi thử lại.'
    : 'Too many requests. Please wait a minute and try again.';

/** Gửi email đặt lại mật khẩu. Luôn báo "đã gửi" để không lộ email nào đã đăng ký. */
export async function requestPasswordReset(
  locale: Locale,
  _state: PasswordResetState,
  form: FormData,
): Promise<PasswordResetState> {
  const parsed = forgotPasswordSchema.safeParse({ email: form.get('email') });
  if (!parsed.success)
    return {
      fields: {
        email: locale === 'vi' ? 'Nhập email hợp lệ, ví dụ ten@gmail.com.' : 'Enter a valid email.',
      },
    };
  try {
    await apiVoid('/auth/forgot-password', { method: 'POST', body: parsed.data, locale });
  } catch (error) {
    if (error instanceof ApiRequestError && error.statusCode === 429)
      return { error: tooMany(locale) };
    return { error: errorMessage(error) };
  }
  return { sent: true, email: parsed.data.email };
}

/** Đặt mật khẩu mới bằng token trong link; xong chuyển về đăng nhập kèm thông báo thành công. */
export async function resetPassword(
  locale: Locale,
  _state: PasswordResetState,
  form: FormData,
): Promise<PasswordResetState> {
  const vi = locale === 'vi';
  const newPassword = String(form.get('newPassword') ?? '');
  if (newPassword !== String(form.get('confirmPassword') ?? ''))
    return {
      fields: { confirmPassword: vi ? 'Mật khẩu nhập lại chưa khớp.' : 'Passwords do not match.' },
    };
  const parsed = resetPasswordSchema.safeParse({ token: form.get('token'), newPassword });
  if (!parsed.success) {
    const tokenIssue = parsed.error.issues.some((issue) => issue.path[0] === 'token');
    if (tokenIssue)
      return {
        error: vi
          ? 'Link đặt lại mật khẩu không hợp lệ. Vui lòng yêu cầu link mới.'
          : 'This reset link is invalid. Please request a new one.',
      };
    return {
      fields: {
        newPassword: vi
          ? 'Mật khẩu cần ít nhất 8 ký tự, gồm cả chữ và số.'
          : 'Use at least 8 characters with a letter and a number.',
      },
    };
  }
  try {
    await apiVoid('/auth/reset-password', { method: 'POST', body: parsed.data, locale });
  } catch (error) {
    if (error instanceof ApiRequestError && error.statusCode === 429)
      return { error: tooMany(locale) };
    return { error: errorMessage(error) };
  }
  redirect(`/${locale}/login?reset=1`);
}
