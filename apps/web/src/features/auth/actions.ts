'use server';
import { redirect } from 'next/navigation';
import { AuthError, CredentialsSignin } from 'next-auth';
import { registerCandidateSchema, registerRecruiterSchema } from '@ltwnc/shared';
import { signIn, signOut } from '@/auth';
import { apiData } from '@/lib/api/server';
import { errorMessage } from '@/lib/api/errors';
import { clearAuthCookies } from '@/lib/auth/clear-cookies';
import { safeReturnTo, type Locale } from '@/lib/routes';
export type AuthState = { error?: string; fields?: Record<string, string> };

/** Câu báo lỗi đăng ký theo từng trường, nói rõ yêu cầu thay vì "kiểm tra giá trị". */
function registerFieldMessage(field: string, locale: Locale): string {
  const vi = locale === 'vi';
  switch (field) {
    case 'name':
      return vi ? 'Họ tên cần từ 2 đến 100 ký tự.' : 'Your name must be 2–100 characters.';
    case 'email':
      return vi
        ? 'Email chưa đúng định dạng, ví dụ ten@gmail.com.'
        : 'Enter a valid email, e.g. name@gmail.com.';
    case 'password':
      return vi
        ? 'Mật khẩu cần ít nhất 8 ký tự, gồm cả chữ và số.'
        : 'Use at least 8 characters with a letter and a number.';
    case 'companyName':
      return vi ? 'Tên công ty cần từ 2 đến 200 ký tự.' : 'Company name must be 2–200 characters.';
    case 'website':
      return vi
        ? 'Website cần bắt đầu bằng http:// hoặc https://.'
        : 'The website must start with http:// or https://.';
    default:
      return vi ? 'Vui lòng kiểm tra giá trị này.' : 'Please check this value.';
  }
}
export async function authenticate(
  locale: Locale,
  kind: 'login' | 'candidate' | 'recruiter',
  _state: AuthState,
  form: FormData,
): Promise<AuthState> {
  const values = {
    email: form.get('email'),
    password: form.get('password'),
    name: form.get('name'),
    ...(kind === 'recruiter' && {
      company: {
        translations: { vi: { name: form.get('companyName') } },
        website: form.get('website') || null,
      },
    }),
  };
  try {
    if (kind !== 'login') {
      const parsed = (
        kind === 'candidate' ? registerCandidateSchema : registerRecruiterSchema
      ).safeParse(values);
      if (!parsed.success)
        return {
          fields: Object.fromEntries(
            parsed.error.issues.map((i) => {
              const field =
                i.path[0] === 'company'
                  ? i.path[1] === 'website'
                    ? 'website'
                    : 'companyName'
                  : String(i.path[0]);
              return [field, registerFieldMessage(field, locale)];
            }),
          ),
        };
      await apiData(`/auth/register/${kind}`, { method: 'POST', body: parsed.data, locale });
    }
    await signIn('credentials', {
      email: values.email,
      password: values.password,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof CredentialsSignin && error.code === 'rate_limited')
      return {
        error:
          locale === 'vi'
            ? 'Bạn đã thử quá nhiều lần. Vui lòng đợi một phút rồi thử lại.'
            : 'Too many attempts. Please wait a minute and try again.',
      };
    if (error instanceof CredentialsSignin && error.code === 'account_locked')
      return {
        error:
          locale === 'vi'
            ? 'Tài khoản hiện bị khóa. Vui lòng liên hệ quản trị viên.'
            : 'This account is locked. Please contact an administrator.',
      };
    if (error instanceof CredentialsSignin && error.code === 'service_unavailable')
      return {
        error:
          locale === 'vi'
            ? 'Chưa kết nối được máy chủ. Vui lòng thử lại sau.'
            : 'The service is unavailable. Please try again later.',
      };
    if (error instanceof AuthError)
      return {
        error:
          locale === 'en'
            ? 'Unable to sign in. Check your credentials or try again later.'
            : 'Không thể đăng nhập. Kiểm tra email/mật khẩu hoặc thử lại sau.',
      };
    return { error: errorMessage(error) };
  }
  redirect(safeReturnTo(form.get('returnTo'), `/${locale}/auth/continue`));
}
export async function logoutAction(locale: Locale) {
  await signOut({ redirect: false }).catch(() => undefined);
  await clearAuthCookies();
  redirect(`/${locale}`);
}
export async function googleAction(locale: Locale) {
  await signIn('google', { redirectTo: `/${locale}/auth/continue` });
}
