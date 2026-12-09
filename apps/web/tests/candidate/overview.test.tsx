import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { CandidateProfile, CvFile } from '@ltwnc/shared';
vi.mock('@/lib/auth/require-user', () => ({
  requireUser: vi.fn().mockResolvedValue({ token: 'server-only-test-token' }),
  requireVerifiedUser: vi.fn().mockResolvedValue({
    token: 'server-only-test-token',
    user: {
      id: 'user-1',
      email: 'cand@example.com',
      name: 'Candidate QA',
      role: 'CANDIDATE',
      preferredLocale: 'en',
      avatarUrl: null,
    },
  }),
}));
vi.mock('@/features/account/account-form', () => ({
  AccountForm: ({ kind }: { kind: string }) => <div data-testid={`account-form-${kind}`} />,
}));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn(), apiPage: vi.fn() }));
import Overview from '@/app/[locale]/(candidate)/candidate/(overview)/page';
import { apiData, apiPage } from '@/lib/api/server';
import { profile, id } from '../platform/fixtures';

const complete: CandidateProfile = {
  ...profile,
  completion: { ...profile.completion, canApply: true, percent: 75, missingRequired: [] },
};
const cv: CvFile = {
  id,
  originalName: 'cv.pdf',
  size: 1200,
  isDefault: true,
  createdAt: '2026-12-01T00:00:00Z',
};
async function renderOverview(value: CandidateProfile, cvs: CvFile[]) {
  vi.mocked(apiData).mockResolvedValueOnce(value).mockResolvedValueOnce(cvs);
  vi.mocked(apiPage).mockResolvedValue({
    data: [],
    meta: { page: 1, limit: 5, total: 0, totalPages: 0 },
  });
  render(await Overview({ params: Promise.resolve({ locale: 'en' }) }));
}
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('candidate overview next action', () => {
  it('prioritizes the missing required profile step before uploading a CV', async () => {
    await renderOverview(
      {
        ...profile,
        completion: { ...profile.completion, missingRequired: ['EDUCATION', 'SKILLS'] },
      },
      [],
    );
    expect(screen.getByRole('link', { name: 'My profile →' })).toHaveAttribute(
      'href',
      '/en/candidate/profile?step=education',
    );
    expect(screen.queryByRole('link', { name: 'Upload CV →' })).not.toBeInTheDocument();
  });
  it('directs a complete profile with no CV to upload and explains the application empty state', async () => {
    await renderOverview(complete, []);
    expect(
      screen.getByRole('heading', { name: 'Add a CV to get ready to apply' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Upload CV →' })).toHaveAttribute(
      'href',
      '/en/candidate/cvs',
    );
    expect(screen.getByRole('heading', { name: 'No applications yet' })).toBeInTheDocument();
    expect(screen.queryByText(/Try changing your filters/)).not.toBeInTheDocument();
  });
  it('directs a ready candidate with a CV to recommendations instead of requesting optional projects', async () => {
    await renderOverview(complete, [cv]);
    expect(screen.getByRole('link', { name: 'Recommended jobs →' })).toHaveAttribute(
      'href',
      '/en/candidate/recommended-jobs',
    );
    expect(screen.queryByRole('link', { name: 'My profile →' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Upload CV →' })).not.toBeInTheDocument();
  });
});
