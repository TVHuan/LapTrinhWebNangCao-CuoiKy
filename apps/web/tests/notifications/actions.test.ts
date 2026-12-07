import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NotificationType, Role } from '@ltwnc/shared';

vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/auth/require-user', () => ({ requireUser: vi.fn() }));

import { auth } from '@/auth';
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from '@/features/notifications/actions';
import { getNotificationHref } from '@/features/notifications/notification-link';

import {
  errorResponse,
  installBackend,
  jsonResponse,
  matchOpenApi,
  okData,
} from '../backoffice-ui/backend-harness';

import type { NotificationPayload } from '@ltwnc/shared';

import { GET as listRoute } from '@/app/api/notifications/route';
import { GET as countRoute } from '@/app/api/notifications/unread-count/route';
async function fetchNotificationsAction(locale: string, params: Record<string, unknown> = {}) {
  const qs = new URLSearchParams({ lang: locale });
  for (const [key, value] of Object.entries(params)) qs.set(key, String(value));
  const response = await listRoute(new Request(`http://localhost/api/notifications?${qs}`));
  return { ok: response.ok, data: await response.json() };
}
async function fetchUnreadCountAction(locale: string) {
  expect(['en', 'vi']).toContain(locale);
  const response = await countRoute();
  return response.ok
    ? { ok: true, data: await response.json() }
    : { ok: false, error: { statusCode: response.status } };
}
const mockAuth = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.mockResolvedValue({ backend: { accessToken: 'tok' } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('notification server actions (T09)', () => {
  it('fetchNotificationsAction builds the query string from filters (any logged-in role)', async () => {
    const page = { data: [], meta: { page: 2, limit: 8, total: 0, totalPages: 0 } };
    const { calls } = installBackend(Role.CANDIDATE, () => jsonResponse(page));

    expect(await fetchNotificationsAction('en', { page: 2, limit: 8, unread: true })).toEqual({
      ok: true,
      data: page,
    });
    await fetchNotificationsAction('en');

    expect(calls.map((c) => c.path)).toEqual([
      '/me/notifications?page=2&limit=8&unread=true',
      '/me/notifications',
    ]);
  });

  it('unread count, mark read and mark all read map to the right endpoints', async () => {
    const { calls } = installBackend(Role.RECRUITER, (call) => {
      if (call.path.endsWith('unread-count')) return okData({ count: 4 });
      if (call.path.endsWith('read-all')) return okData({ updated: 4 });
      return okData({ id: 'n1', readAt: '2026-12-01T00:00:00Z' });
    });

    expect((await fetchUnreadCountAction('vi')).data).toEqual({ count: 4 });
    expect((await markNotificationReadAction('vi', 'n1')).data).toMatchObject({ id: 'n1' });
    expect((await markAllNotificationsReadAction('vi')).data).toEqual({ updated: 4 });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /me/notifications/unread-count',
      'PATCH /me/notifications/n1/read',
      'POST /me/notifications/read-all',
    ]);
    expect(calls.map(matchOpenApi)).toEqual([
      'GET /me/notifications/unread-count',
      'PATCH /me/notifications/{id}/read',
      'POST /me/notifications/read-all',
    ]);
  });

  it('marking someone else’s notification returns the backend 404; logged-out returns 401', async () => {
    installBackend(Role.CANDIDATE, () => errorResponse(404, 'NOT_FOUND'));
    expect((await markNotificationReadAction('en', 'other')).error).toMatchObject({
      statusCode: 404,
    });

    mockAuth.mockResolvedValue(null);
    expect((await fetchUnreadCountAction('en')).error).toMatchObject({ statusCode: 401 });
  });
});

describe('getNotificationHref', () => {
  const statusChanged = {
    type: NotificationType.APPLICATION_STATUS_CHANGED,
    data: { applicationId: 'a1' },
  } as unknown as NotificationPayload;

  it.each([
    [
      { type: NotificationType.NEW_APPLICATION, data: { applicationId: 'a7' } },
      Role.RECRUITER,
      '/en/recruiter/applications/a7',
    ],
    [statusChanged, Role.CANDIDATE, '/en/candidate/applications/a1'],
    [statusChanged, undefined, '/en/candidate/applications/a1'],
    [statusChanged, Role.RECRUITER, '/en/recruiter/applications/a1'],
    [
      { type: NotificationType.COMPANY_APPROVED, data: {} },
      Role.RECRUITER,
      '/en/recruiter/company',
    ],
    [
      { type: NotificationType.JOB_HIDDEN, data: { jobId: 'j1' } },
      Role.RECRUITER,
      '/en/recruiter/jobs/j1/edit',
    ],
    [
      { type: 'SOMETHING_NEW', data: { url: 'https://evil.example' } },
      Role.ADMIN,
      '/en/notifications',
    ],
  ])('maps %o for role %s to %s', (payload, role, expected) => {
    expect(getNotificationHref(payload as NotificationPayload, 'en', role)).toBe(expected);
  });
});
