import 'server-only';

import { isErrorCode } from '@ltwnc/shared';
import { ZodError } from 'zod';

import { auth } from '@/auth';
import { requireUser } from '@/lib/auth/require-user';

import type {
  ApiError,
  ApiSuccess,
  ErrorCode,
  IndustryItem,
  Locale,
  LocationItem,
  Paginated,
  SkillItem,
  UserRole,
} from '@ltwnc/shared';

import adminEn from '@/messages/en/admin.json';
import notificationsEn from '@/messages/en/notifications.json';
import recruiterEn from '@/messages/en/recruiter.json';
import uiEn from '@/messages/en/ui.json';
import adminVi from '@/messages/vi/admin.json';
import notificationsVi from '@/messages/vi/notifications.json';
import recruiterVi from '@/messages/vi/recruiter.json';
import uiVi from '@/messages/vi/ui.json';

export const API_BASE_URL =
  process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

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

export class BackendApiError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode | string;
  readonly details: ApiError['details'];
  readonly requestId: string;

  constructor(payload: Partial<ApiError> & { statusCode: number; message: string }) {
    super(payload.message);
    this.name = 'BackendApiError';
    this.statusCode = payload.statusCode;
    this.code = payload.code ?? 'INTERNAL_ERROR';
    this.details = payload.details ?? null;
    this.requestId = payload.requestId ?? '';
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
  if (err instanceof BackendApiError) {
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
  const session = await auth();
  if (!session?.backend || session.error) return null;
  return session.backend.accessToken;
}

async function parseErrorResponse(res: Response): Promise<BackendApiError> {
  try {
    const body = (await res.json()) as Partial<ApiError>;
    return new BackendApiError({
      statusCode: body.statusCode ?? res.status,
      code: isErrorCode(body.code) ? body.code : 'INTERNAL_ERROR',
      message: typeof body.message === 'string' ? body.message : `HTTP ${res.status}`,
      details: body.details ?? null,
      requestId: body.requestId ?? '',
    });
  } catch {
    return new BackendApiError({
      statusCode: res.status,
      code: 'INTERNAL_ERROR',
      message: res.statusText || `HTTP ${res.status}`,
    });
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  locale?: Locale;
  token?: string | null;
}

async function rawRequest(path: string, options: ApiRequestOptions = {}): Promise<Response> {
  const token = options.token === undefined ? await getServerToken() : options.token;
  const headers = new Headers();

  if (options.locale) {
    headers.set('Accept-Language', options.locale);
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body !== undefined && !options.formData) {
    headers.set('Content-Type', 'application/json');
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const res = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    method: options.method ?? 'GET',
    headers,
    body:
      options.formData ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined),
    cache: 'no-store',
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return res;
}

export async function apiData<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const res = await rawRequest(path, options);
  const json = (await res.json()) as ApiSuccess<T>;
  return json.data;
}

export async function apiPage<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<Paginated<T>> {
  const res = await rawRequest(path, options);
  return (await res.json()) as Paginated<T>;
}

export async function apiVoid(path: string, options: ApiRequestOptions = {}): Promise<void> {
  await rawRequest(path, options);
}

/**
 * Verifies the user session and role on the server before rendering any backoffice page.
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
 * Non-redirecting role check for Server Actions and Route Handlers.
 * Throws BackendApiError (401/403) when unauthenticated or unauthorized.
 */
export async function assertBackofficeRole(
  locale: Locale,
  allowedRoles?: readonly UserRole[],
): Promise<ServerAuthContext> {
  const token = await getServerToken();
  if (!token) {
    throw new BackendApiError({
      statusCode: 401,
      code: 'AUTH_TOKEN_INVALID',
      message: 'Authentication required',
    });
  }

  const user = await apiData<ServerUser>('/auth/me', { locale, token });
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new BackendApiError({
      statusCode: 403,
      code: 'FORBIDDEN',
      message: 'Insufficient permissions',
    });
  }

  return { user, token };
}

export interface MetaCatalog {
  skills: SkillItem[];
  industries: IndustryItem[];
  locations: LocationItem[];
}

export async function getMetaCatalog(locale: Locale): Promise<MetaCatalog> {
  const [skills, industries, locations] = await Promise.all([
    apiData<SkillItem[]>(`/meta/skills?lang=${locale}`, { locale, token: null }).catch(() => []),
    apiData<IndustryItem[]>(`/meta/industries?lang=${locale}`, { locale, token: null }).catch(
      () => [],
    ),
    apiData<LocationItem[]>(`/meta/locations?lang=${locale}`, { locale, token: null }).catch(
      () => [],
    ),
  ]);
  return { skills, industries, locations };
}
