import 'server-only';

import { apiRequest, apiPage as pageRequest, API_BASE_URL } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
import { ZodError } from 'zod';

import { getServerSession } from '@/lib/auth/session';
import { requireUser } from '@/lib/auth/require-user';

import type { ApiError, ApiSuccess, Locale, Paginated, UserRole } from '@ltwnc/shared';

import adminEn from '@/messages/en/admin.json';
import notificationsEn from '@/messages/en/notifications.json';
import recruiterEn from '@/messages/en/recruiter.json';
import uiEn from '@/messages/en/ui.json';
import adminVi from '@/messages/vi/admin.json';
import notificationsVi from '@/messages/vi/notifications.json';
import recruiterVi from '@/messages/vi/recruiter.json';
import uiVi from '@/messages/vi/ui.json';

export { API_BASE_URL };

export interface ServerUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string | null;
  preferredLocale?: Locale;
}

export interface ServerAuthContext {
  user: ServerUser;
  token: string;
}

// Constructor compatibility for action errors; the transport uses one error type.
export class BackendApiError extends ApiRequestError {
  constructor(payload: Partial<ApiError> & { statusCode: number; message: string }) {
    super(
      payload.statusCode,
      payload.code ?? 'INTERNAL_ERROR',
      payload.message,
      payload.details ?? null,
      payload.requestId ?? '',
    );
    this.name = 'BackendApiError';
  }
}

export function normalizeLocale(value: string): Locale {
  return value === 'en' ? 'en' : 'vi';
}

export function getBackofficeMessages(locale: Locale) {
  return locale === 'en'
    ? { ui: uiEn, recruiter: recruiterEn, admin: adminEn, notifications: notificationsEn }
    : { ui: uiVi, recruiter: recruiterVi, admin: adminVi, notifications: notificationsVi };
}

export type BackofficeMessages = ReturnType<typeof getBackofficeMessages>;

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: {
    statusCode: number;
    code: string;
    message: string;
    details: ApiError['details'];
  };
}

export function toActionError(err: unknown): ActionResult<never> {
  if (err instanceof ZodError) {
    // Payload sai schema ở server action: trả 400 kèm lỗi theo trường, không lộ JSON thô.
    return {
      ok: false,
      error: {
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message: err.issues[0]?.message ?? 'Validation failed',
        details: err.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    };
  }
  if (err instanceof ApiRequestError || err instanceof BackendApiError) {
    return {
      ok: false,
      error: {
        statusCode: err.statusCode,
        code: err.code,
        message: err.message,
        details: err.details,
      },
    };
  }
  return {
    ok: false,
    error: {
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: err instanceof Error ? err.message : 'Unexpected error',
      details: null,
    },
  };
}

/**
 * Reads the backend access token from the Auth.js session (server only, never exposed to
 * client components). Auth.js already refreshes the token pair before it expires.
 */
export async function getServerToken(): Promise<string | null> {
  const session = await getServerSession();
  if (!session?.backend || session.error) return null;
  return session.backend.accessToken;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  locale?: Locale;
  token?: string | null;
}

// Auth adapter only: all network/cache/deadline/error handling lives in lib/api/server.
async function request<T>(path: string, options: ApiRequestOptions): Promise<T> {
  const token = options.token === undefined ? await getServerToken() : options.token;
  return apiRequest<T>(path, {
    method: options.method,
    body: options.formData ?? options.body,
    locale: options.locale,
    token: token ?? undefined,
  });
}
export async function apiData<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  return (await request<ApiSuccess<T>>(path, options)).data;
}
export async function apiPage<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<Paginated<T>> {
  const token = options.token === undefined ? await getServerToken() : options.token;
  return pageRequest<T>(path, { locale: options.locale, token: token ?? undefined });
}
export async function apiVoid(path: string, options: ApiRequestOptions = {}): Promise<void> {
  await request<void>(path, options);
}

/**
 * Checks the session and role for a backoffice page from the session cookie (no /auth/me).
 * Delegates to the shared `requireUser` helper (H01 contract): it handles expired sessions,
 * backend 401/403 and wrong roles with the same redirects as the rest of the app.
 */
export async function requireBackofficeUser(
  locale: Locale,
  allowedRoles?: readonly UserRole[],
): Promise<ServerAuthContext> {
  const { user, token } = await requireUser(allowedRoles, locale);
  return { user, token };
}

/**
 * Non-redirecting session role check for operations forwarded to protected API routes.
 * Throws BackendApiError (401/403) when unauthenticated or unauthorized.
 */
export async function assertBackofficeRole(
  locale: Locale,
  allowedRoles?: readonly UserRole[],
): Promise<ServerAuthContext> {
  const session = await getServerSession();
  const token = session?.error ? null : session?.backend?.accessToken;
  if (!token) {
    throw new BackendApiError({
      statusCode: 401,
      code: 'AUTH_TOKEN_INVALID',
      message: 'Authentication required',
    });
  }

  // This is a fast session check, not the authorization boundary. The protected
  // backend endpoint re-reads and authorizes the live user on every operation.
  const user = session?.user?.role
    ? (session.user as ServerUser)
    : await apiData<ServerUser>('/auth/me', { locale, token });
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new BackendApiError({
      statusCode: 403,
      code: 'FORBIDDEN',
      message: 'Insufficient permissions',
    });
  }

  return { user, token };
}

export { getMeta as getMetaCatalog } from '@/lib/api/meta';
