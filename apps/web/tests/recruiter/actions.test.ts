import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplicationStatus, Role, WorkMode } from '@ltwnc/shared';

vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/auth/require-user', () => ({ requireUser: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from 'next/cache';

import { auth } from '@/auth';
import {
  changeApplicationStatusAction,
  createApplicationNoteAction,
  getFreshCvDownloadUrlAction,
} from '@/features/recruiter/applications/actions';
import {
  updateRecruiterCompanyAction,
  uploadCompanyLogoAction,
} from '@/features/recruiter/company/actions';
import {
  closeRecruiterJobAction,
  createRecruiterJobAction,
  deleteRecruiterJobAction,
  publishRecruiterJobAction,
  reopenRecruiterJobAction,
  updateRecruiterJobAction,
} from '@/features/recruiter/jobs/actions';

import {
  errorResponse,
  installBackend,
  matchOpenApi,
  okData,
} from '../backoffice-ui/backend-harness';

import type { CreateJobInput } from '@ltwnc/shared';

const mockAuth = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;

const validJob: CreateJobInput = {
  workMode: WorkMode.REMOTE,
  isPaid: false,
  currency: 'VND',
  quantity: 2,
  skills: [],
  translations: { vi: { title: 'Thuc tap React' }, en: null },
};

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.mockResolvedValue({ backend: { accessToken: 'rec-token' } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('recruiter server actions (T09)', () => {
  it('createRecruiterJobAction posts parsed payload and revalidates job pages', async () => {
    const { calls } = installBackend(Role.RECRUITER, () => okData({ id: 'job-1' }));

    const res = await createRecruiterJobAction('en', validJob);

    expect(res).toEqual({ ok: true, data: { id: 'job-1' } });
    expect(calls[0]).toMatchObject({ path: '/recruiter/jobs', method: 'POST' });
    expect(calls[0].headers.get('Authorization')).toBe('Bearer rec-token');
    expect(revalidatePath).toHaveBeenCalledWith('/en/recruiter/jobs');
    expect(revalidatePath).toHaveBeenCalledWith('/en/recruiter');
  });

  it('candidate calling a recruiter action gets 403 and the backend write is never sent', async () => {
    const { calls } = installBackend(Role.CANDIDATE, () => okData({ id: 'x' }));

    const res = await publishRecruiterJobAction('vi', 'job-1');

    expect(res.ok).toBe(false);
    expect(res.error).toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
    expect(calls).toHaveLength(0);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('unauthenticated recruiter action returns 401', async () => {
    mockAuth.mockResolvedValue(null);
    installBackend(Role.RECRUITER, () => okData(null));

    const res = await closeRecruiterJobAction('vi', 'job-1');
    expect(res.error).toMatchObject({ statusCode: 401, code: 'AUTH_TOKEN_INVALID' });
  });

  it("acting on another company's job surfaces backend 404/403 unchanged", async () => {
    installBackend(Role.RECRUITER, (call) =>
      call.path.includes('foreign-404')
        ? errorResponse(404, 'NOT_FOUND', 'Job not found')
        : errorResponse(403, 'FORBIDDEN', 'Not your company'),
    );

    const notFound = await deleteRecruiterJobAction('en', 'foreign-404');
    expect(notFound.error).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });

    const forbidden = await updateRecruiterJobAction('en', 'foreign-403', { quantity: 3 });
    expect(forbidden.error).toMatchObject({ statusCode: 403, message: 'Not your company' });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('delete / close / reopen hit the right endpoints and methods', async () => {
    const { calls } = installBackend(Role.RECRUITER, (call) =>
      call.method === 'DELETE' ? new Response(null, { status: 204 }) : okData({ id: 'job-1' }),
    );

    expect(await deleteRecruiterJobAction('vi', 'job-1')).toEqual({ ok: true });
    expect((await closeRecruiterJobAction('vi', 'job-1')).ok).toBe(true);
    const reopenAt = '2099-01-01T00:00:00.000Z';
    expect((await reopenRecruiterJobAction('vi', 'job-1', { expiresAt: reopenAt })).ok).toBe(true);

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'DELETE /recruiter/jobs/job-1',
      'POST /recruiter/jobs/job-1/close',
      'POST /recruiter/jobs/job-1/reopen',
    ]);
    expect(calls[2].body).toEqual({ expiresAt: reopenAt });
  });

  it('client-side schema violations are rejected before any write request', async () => {
    const { calls } = installBackend(Role.RECRUITER, () => okData({}));

    const res = await reopenRecruiterJobAction('vi', 'job-1', { expiresAt: 'not-a-date' });

    expect(res.ok).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it('updateRecruiterCompanyAction PUTs the company and maps validation details', async () => {
    let next = okData({ id: 'c1' });
    const { calls } = installBackend(Role.RECRUITER, () => next);
    const input = {
      website: null,
      size: null,
      industryId: null,
      locationId: null,
      address: null,
      translations: { vi: { name: 'Cong ty ACME' }, en: null },
    };

    expect(await updateRecruiterCompanyAction('vi', input)).toEqual({
      ok: true,
      data: { id: 'c1' },
    });
    expect(calls[0]).toMatchObject({ method: 'PUT', path: '/recruiter/company' });

    next = new Response(
      JSON.stringify({
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message: 'Invalid',
        details: [{ field: 'website', message: 'Invalid URL' }],
      }),
      { status: 400 },
    );
    const failed = await updateRecruiterCompanyAction('vi', input);
    expect(failed.error).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      details: [{ field: 'website', message: 'Invalid URL' }],
    });
  });

  it('uploadCompanyLogoAction forwards multipart form data', async () => {
    const { calls } = installBackend(Role.RECRUITER, () =>
      okData({ logoUrl: 'https://cdn/x.png' }),
    );
    const fd = new FormData();
    fd.set('file', new Blob(['png']), 'logo.png');

    const res = await uploadCompanyLogoAction('en', fd);

    expect(res.data).toEqual({ logoUrl: 'https://cdn/x.png' });
    expect(calls[0].body).toBe(fd);
    expect(calls[0].headers.get('Content-Type')).toBeNull();
  });

  it('application status change sends transition + note; 409 conflict is preserved for the UI', async () => {
    let next = okData({ id: 'app-1', status: ApplicationStatus.REVIEWING });
    const { calls } = installBackend(Role.RECRUITER, () => next);

    const ok = await changeApplicationStatusAction('en', 'app-1', {
      to: ApplicationStatus.REVIEWING,
      note: '  Looks good  ',
    });
    expect(ok.ok).toBe(true);
    expect(calls[0]).toMatchObject({
      method: 'PATCH',
      path: '/recruiter/applications/app-1/status',
      body: { to: ApplicationStatus.REVIEWING, note: 'Looks good' },
    });
    expect(revalidatePath).toHaveBeenCalledWith('/en/recruiter/applications/app-1');

    next = errorResponse(409, 'APPLICATION_STATUS_CONFLICT', 'Stale');
    const conflict = await changeApplicationStatusAction('en', 'app-1', {
      to: ApplicationStatus.INTERVIEW,
      note: null,
    });
    expect(conflict.error).toMatchObject({
      statusCode: 409,
      code: 'APPLICATION_STATUS_CONFLICT',
    });
  });

  it('internal notes are append-only POSTs; CV URL is fetched fresh per click', async () => {
    const { calls } = installBackend(Role.RECRUITER, (call) =>
      call.path.startsWith('/files/cvs')
        ? okData({ url: 'https://signed/cv.pdf?sig=1' })
        : okData({ id: 'note-1', content: 'Strong' }),
    );

    const note = await createApplicationNoteAction('vi', 'app-1', { content: 'Strong' });
    expect(note.data).toMatchObject({ id: 'note-1' });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/recruiter/applications/app-1/notes',
    });

    await getFreshCvDownloadUrlAction('vi', 'cv-1');
    const cv = await getFreshCvDownloadUrlAction('vi', 'cv-1');
    expect(cv.data?.url).toContain('signed');
    expect(calls.filter((c) => c.path === '/files/cvs/cv-1')).toHaveLength(2);
  });

  it('every recruiter action matches the backend contract in apps/api/openapi.json', async () => {
    const { calls } = installBackend(Role.RECRUITER, (call) =>
      call.method === 'DELETE' ? new Response(null, { status: 204 }) : okData({ id: 'x' }),
    );

    await createRecruiterJobAction('vi', validJob);
    await updateRecruiterJobAction('vi', 'j1', { quantity: 2 });
    await deleteRecruiterJobAction('vi', 'j1');
    await publishRecruiterJobAction('vi', 'j1');
    await closeRecruiterJobAction('vi', 'j1');
    await reopenRecruiterJobAction('vi', 'j1', { expiresAt: '2099-01-01T00:00:00.000Z' });
    await updateRecruiterCompanyAction('vi', {
      translations: { vi: { name: 'Cong ty ACME' }, en: null },
    });
    await uploadCompanyLogoAction('vi', new FormData());
    await changeApplicationStatusAction('vi', 'a1', {
      to: ApplicationStatus.INTERVIEW,
      note: null,
    });
    await createApplicationNoteAction('vi', 'a1', { content: 'Note' });

    expect(calls.map(matchOpenApi)).toEqual([
      'POST /recruiter/jobs',
      'PATCH /recruiter/jobs/{id}',
      'DELETE /recruiter/jobs/{id}',
      'POST /recruiter/jobs/{id}/publish',
      'POST /recruiter/jobs/{id}/close',
      'POST /recruiter/jobs/{id}/reopen',
      'PUT /recruiter/company',
      'POST /recruiter/company/logo',
      'PATCH /recruiter/applications/{id}/status',
      'POST /recruiter/applications/{id}/notes',
    ]);
  });
});
