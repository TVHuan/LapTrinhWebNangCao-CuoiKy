import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Role } from '@ltwnc/shared';
import { z } from 'zod';

vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/auth/require-user', () => ({ requireUser: vi.fn() }));

import { auth } from '@/auth';
import {
  BackendApiError,
  apiData,
  apiPage,
  apiVoid,
  assertBackofficeRole,
  getBackofficeMessages,
  getMetaCatalog,
  getServerToken,
  normalizeLocale,
  requireBackofficeUser,
  toActionError,
} from '@/components/backoffice/api-client';
import { requireUser } from '@/lib/auth/require-user';

import { errorResponse, installBackend, jsonResponse, okData } from './backend-harness';

const mockAuth = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;

function sessionWithToken(token = 'access-1') {
  return { backend: { accessToken: token }, user: { id: 'user-1' } };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.mockResolvedValue(sessionWithToken());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api-client: error mapping', () => {
  it('toActionError keeps backend status/code/details and hides other errors behind 500', () => {
    const backend = new BackendApiError({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Job not found',
      details: [{ field: 'id', message: 'missing' }],
    });
    expect(toActionError(backend)).toEqual({
      ok: false,
      error: {
        statusCode: 404,
        code: 'NOT_FOUND',
        message: 'Job not found',
        details: [{ field: 'id', message: 'missing' }],
      },
    });

    expect(toActionError(new Error('boom')).error).toMatchObject({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'boom',
      details: null,
    });
    expect(toActionError('weird').error?.message).toBe('Unexpected error');
  });

  it('toActionError maps ZodError to 400 VALIDATION_FAILED with field details', () => {
    const parsed = z.object({ reason: z.string().min(5, 'too short') }).safeParse({ reason: 'x' });
    expect(parsed.success).toBe(false);
    expect(toActionError(parsed.error).error).toEqual({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      message: 'too short',
      details: [{ field: 'reason', message: 'too short' }],
    });
  });

  it('BackendApiError fills defaults for code, details and requestId', () => {
    const err = new BackendApiError({ statusCode: 502, message: 'Bad gateway' });
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('BackendApiError');
    expect(err.code).toBe('INTERNAL_ERROR');
    expect(err.details).toBeNull();
    expect(err.requestId).toBe('');
  });

  it('normalizeLocale falls back to vi and messages follow the locale', () => {
    expect(normalizeLocale('en')).toBe('en');
    expect(normalizeLocale('fr')).toBe('vi');
    expect(getBackofficeMessages('en').ui.cancel).toBe('Cancel');
    expect(getBackofficeMessages('vi').ui.cancel).not.toBe('Cancel');
  });
});

describe('api-client: token + requests', () => {
  it('getServerToken returns null without a session or when refresh failed', async () => {
    mockAuth.mockResolvedValueOnce(null);
    expect(await getServerToken()).toBeNull();

    mockAuth.mockResolvedValueOnce({ ...sessionWithToken(), error: 'RefreshTokenError' });
    expect(await getServerToken()).toBeNull();

    expect(await getServerToken()).toBe('access-1');
  });

  it('apiData sends bearer token, locale and JSON body, and unwraps `data`', async () => {
    const { calls } = installBackend(Role.RECRUITER, () => okData({ id: 'job-1' }));

    const data = await apiData<{ id: string }>('recruiter/jobs', {
      method: 'POST',
      body: { title: 'Intern' },
      locale: 'en',
    });

    expect(data).toEqual({ id: 'job-1' });
    expect(calls).toHaveLength(1);
    expect(calls[0].path).toBe('/recruiter/jobs');
    expect(calls[0].method).toBe('POST');
    expect(calls[0].headers.get('Authorization')).toBe('Bearer access-1');
    expect(calls[0].headers.get('Accept-Language')).toBe('en');
    expect(calls[0].headers.get('Content-Type')).toBe('application/json');
    expect(calls[0].body).toEqual({ title: 'Intern' });
  });

  it('does not set JSON content-type for FormData and omits auth when token is null', async () => {
    const { calls } = installBackend(Role.RECRUITER, () => okData({ logoUrl: 'x' }));
    const formData = new FormData();
    formData.set('file', new Blob(['x']), 'logo.png');

    await apiData('/recruiter/company/logo', { method: 'POST', formData, token: null });

    expect(calls[0].headers.get('Content-Type')).toBeNull();
    expect(calls[0].headers.get('Authorization')).toBeNull();
    expect(calls[0].body).toBeInstanceOf(FormData);
    expect(mockAuth).not.toHaveBeenCalled();
  });

  it('apiPage returns the whole paginated envelope and apiVoid resolves', async () => {
    const page = { data: [{ id: 'n1' }], meta: { page: 1, limit: 8, total: 1, totalPages: 1 } };
    installBackend(Role.CANDIDATE, (call) =>
      call.method === 'DELETE' ? new Response(null, { status: 204 }) : jsonResponse(page),
    );

    await expect(apiPage('/me/notifications')).resolves.toEqual(page);
    await expect(apiVoid('/recruiter/jobs/j1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('maps backend errors: known code kept, unknown code is preserved, non-JSON → statusText', async () => {
    let next: Response = errorResponse(409, 'APPLICATION_STATUS_CONFLICT', 'Conflict');
    installBackend(Role.RECRUITER, () => next);

    await expect(apiData('/x')).rejects.toMatchObject({
      statusCode: 409,
      code: 'APPLICATION_STATUS_CONFLICT',
      message: 'Conflict',
      requestId: 'req-1',
    });

    next = errorResponse(418, 'SOMETHING_MADE_UP', 'Teapot');
    await expect(apiData('/x')).rejects.toMatchObject({
      statusCode: 418,
      code: 'SOMETHING_MADE_UP',
    });

    next = new Response('<html>oops</html>', { status: 502, statusText: 'Bad Gateway' });
    await expect(apiData('/x')).rejects.toMatchObject({
      statusCode: 502,
      code: 'INTERNAL_ERROR',
      message: 'Bad Gateway',
    });
  });
});

describe('api-client: role checks', () => {
  it('assertBackofficeRole throws 401 without a token and never calls the backend', async () => {
    mockAuth.mockResolvedValue(null);
    const { fetchMock } = installBackend(Role.ADMIN, () => okData(null));

    await expect(assertBackofficeRole('vi', [Role.ADMIN])).rejects.toMatchObject({
      statusCode: 401,
      code: 'AUTH_TOKEN_INVALID',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('assertBackofficeRole throws 403 when the live backend role is not allowed', async () => {
    installBackend(Role.CANDIDATE, () => okData(null));
    await expect(assertBackofficeRole('en', [Role.ADMIN])).rejects.toMatchObject({
      statusCode: 403,
      code: 'FORBIDDEN',
    });
  });

  it('assertBackofficeRole returns user + token for an allowed role (or any role when unrestricted)', async () => {
    installBackend(Role.RECRUITER, () => okData(null), 'rec-9');
    await expect(assertBackofficeRole('en', [Role.RECRUITER])).resolves.toMatchObject({
      user: { id: 'rec-9', role: Role.RECRUITER },
      token: 'access-1',
    });
    await expect(assertBackofficeRole('en')).resolves.toMatchObject({ token: 'access-1' });
  });

  it('requireBackofficeUser delegates to requireUser with roles and locale', async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: 'a1', email: 'a@x.com', name: 'A', role: Role.ADMIN },
      token: 'tok',
    } as never);

    await expect(requireBackofficeUser('en', [Role.ADMIN])).resolves.toEqual({
      user: { id: 'a1', email: 'a@x.com', name: 'A', role: Role.ADMIN },
      token: 'tok',
    });
    expect(requireUser).toHaveBeenCalledWith([Role.ADMIN], 'en');
  });

  it('getMetaCatalog loads cached public catalogs without auth and surfaces failures', async () => {
    const { calls } = installBackend(null, (call) => {
      if (call.path.startsWith('/meta/skills')) return okData([{ id: 's1', name: 'React' }]);
      if (call.path.startsWith('/meta/industries')) return errorResponse(500, 'INTERNAL_ERROR');
      return okData([{ id: 'l1', name: 'Hanoi' }]);
    });

    await expect(getMetaCatalog('en')).rejects.toMatchObject({ statusCode: 500 });
    expect(calls.map((c) => c.path).sort()).toEqual([
      '/meta/industries',
      '/meta/locations',
      '/meta/skills',
    ]);
    expect(calls.every((c) => c.headers.get('Authorization') === null)).toBe(true);
  });
  it('a mutation session check does not preflight /auth/me when claims are available', async () => {
    mockAuth.mockResolvedValue({ ...sessionWithToken(), user: { id: 'u1', role: Role.RECRUITER } });
    const { fetchMock } = installBackend(Role.RECRUITER, () => okData(null));
    expect(await assertBackofficeRole('en', [Role.RECRUITER])).toMatchObject({
      token: 'access-1',
      user: { role: Role.RECRUITER },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
