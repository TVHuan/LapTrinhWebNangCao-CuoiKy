'use server';
import { revalidatePath } from 'next/cache';
import {
  changePasswordSchema,
  updateMeSchema,
  type AuthResponse,
  type AuthUser,
  type AvatarResult,
} from '@ltwnc/shared';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { clearAuthCookies } from '@/lib/auth/clear-cookies';
import { apiData, apiVoid } from '@/lib/api/server';
import { errorMessage, ApiRequestError } from '@/lib/api/errors';
import { auth, updateSession, signOut } from '@/auth';
import type { Locale } from '@/lib/routes';
import type { MutationState } from '@/features/candidate/actions';
export async function updateAccount(
  locale: Locale,
  kind: 'profile' | 'avatar' | 'password' | 'logout-all',
  _state: MutationState,
  form: FormData,
): Promise<MutationState> {
  // Không dùng requireUser (getServerSession có React cache): updateSession ghi cookie mới làm
  // Next render lại route trong cùng request, và bản cache sẽ còn giữ access token cũ.
  const current = await auth();
  if (!current?.backend || current.error) redirect(`/${locale}/login`);
  const token = current.backend.accessToken;
  let logOut = false;
  let passwordChanged = false;
  try {
    if (kind === 'profile') {
      const result = updateMeSchema.safeParse({
        name: form.get('name'),
        preferredLocale: form.get('preferredLocale'),
      });
      if (!result.success)
        return {
          error:
            locale === 'vi' ? 'Kiểm tra tên và ngôn ngữ.' : 'Please check your name and language.',
          fields: Object.fromEntries(
            result.error.issues.map((issue) => [
              issue.path.join('.'),
              locale === 'vi' ? 'Vui lòng kiểm tra giá trị này.' : 'Please check this value.',
            ]),
          ),
        };
      const updated = await apiData<AuthUser>('/auth/me', {
        method: 'PATCH',
        body: result.data,
        token,
        locale,
      });
      await updateSession({
        user: { name: updated.name, preferredLocale: updated.preferredLocale },
      });
    }
    if (kind === 'avatar') {
      const file = form.get('file');
      if (
        !(file instanceof File) ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        file.size > 2 * 1024 * 1024 ||
        file.size === 0
      )
        return {
          error:
            locale === 'vi'
              ? 'Ảnh JPG, PNG hoặc WebP, tối đa 2 MB.'
              : 'Choose a JPG, PNG or WebP image up to 2 MB.',
        };
      const body = new FormData();
      body.set('file', file);
      const updated = await apiData<AvatarResult>('/auth/me/avatar', {
        method: 'POST',
        body,
        token,
        locale,
      });
      await updateSession({ user: { avatarUrl: updated.avatarUrl } });
    }
    if (kind === 'password') {
      const result = changePasswordSchema.safeParse({
        currentPassword: form.get('currentPassword') || undefined,
        newPassword: form.get('newPassword'),
      });
      if (!result.success)
        return {
          error:
            locale === 'vi'
              ? 'Mật khẩu mới cần ít nhất 8 ký tự, có chữ và số, khác mật khẩu hiện tại.'
              : 'Use a new password with at least 8 characters, a letter and a number.',
          fields: Object.fromEntries(
            result.error.issues.map((issue) => [
              issue.path.join('.') || 'newPassword',
              locale === 'vi' ? 'Vui lòng kiểm tra mật khẩu này.' : 'Please check this password.',
            ]),
          ),
        };
      const backend = await apiData<AuthResponse>('/auth/me/password', {
        method: 'PATCH',
        body: result.data,
        token,
        locale,
      });
      await updateSession({ backend });
      passwordChanged = true;
    }
    if (kind === 'logout-all') {
      await apiVoid('/auth/logout-all', { method: 'POST', token, locale });
      logOut = true;
    }
    // Đổi mật khẩu không đổi dữ liệu hiển thị. Render lại layout trong cùng request sẽ dùng
    // phiên đã cache (access token cũ, vừa bị backend vô hiệu) và đá người dùng ra trang đăng nhập.
    if (kind !== 'password') revalidatePath(`/${locale}`, 'layout');
  } catch (error) {
    return {
      error: errorMessage(error),
      fields:
        error instanceof ApiRequestError
          ? Object.fromEntries((error.details ?? []).map((x) => [x.field, x.message]))
          : undefined,
    };
  }
  if (passwordChanged) {
    // Chuyển trang thay vì render lại tại chỗ: lần render trong cùng request vẫn đọc cookie phiên cũ.
    redirect(`${await currentPath(locale)}?passwordChanged=1`);
  }
  if (logOut) {
    await clearAuthCookies();
    await signOut({ redirectTo: `/${locale}/login` });
  }
  return { success: locale === 'vi' ? 'Đã cập nhật thành công.' : 'Updated successfully.' };
}

async function currentPath(locale: Locale) {
  const referer = (await headers()).get('referer');
  try {
    const path = referer ? new URL(referer).pathname : '';
    if (path.startsWith(`/${locale}/`)) return path;
  } catch {
    // referer hỏng: về trang tài khoản mặc định
  }
  return `/${locale}/candidate`;
}
