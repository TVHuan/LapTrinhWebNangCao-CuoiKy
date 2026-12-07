import { beforeEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth/require-user', () => ({
  requireUser: vi.fn().mockResolvedValue({ token: 'private' }),
}));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn(), apiPage: vi.fn() }));
vi.mock('@/features/candidate/action-form', () => ({ ActionForm: () => null }));
import { apiData, apiPage } from '@/lib/api/server';
import { JobLibrary } from '@/features/candidate/job-library';
import { job } from '../platform/fixtures';
beforeEach(() => vi.clearAllMocks());
it('renders the array contract of recommendations with exactly one API read and no profile preflight', async () => {
  const recommended = { ...job, matchScore: 80, matchedSkills: job.skills };
  delete (recommended as Partial<typeof recommended>).isAcceptingApplications;
  vi.mocked(apiData).mockResolvedValue([recommended]);
  render(await JobLibrary({ locale: 'en', kind: 'recommended-jobs', query: { page: '2' } }));
  expect(screen.getByText(/80%/)).toBeInTheDocument();
  expect(apiData).toHaveBeenCalledExactlyOnceWith('/me/recommended-jobs', {
    token: 'private',
    locale: 'en',
  });
  expect(apiPage).not.toHaveBeenCalled();
  expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
});
it('preserves real pagination for saved jobs', async () => {
  vi.mocked(apiPage).mockResolvedValue({
    data: [],
    meta: { page: 2, limit: 12, total: 25, totalPages: 3 },
  });
  render(await JobLibrary({ locale: 'en', kind: 'saved-jobs', query: { page: '2' } }));
  expect(apiPage).toHaveBeenCalledWith('/me/saved-jobs?page=2&limit=12', {
    token: 'private',
    locale: 'en',
  });
  expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('2 / 3');
});
