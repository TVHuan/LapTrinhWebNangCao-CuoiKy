import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { CompanyStatus, JobStatus, Role, UserStatus } from '@ltwnc/shared';

import { AdminCompaniesClient } from '@/features/admin/components/admin-companies-client';
import { AdminJobsClient } from '@/features/admin/components/admin-jobs-client';
import { AdminUsersClient } from '@/features/admin/components/admin-users-client';

const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: refreshMock }),
  usePathname: () => '/en/admin/users',
  useSearchParams: () => new URLSearchParams(),
}));

const approveCompanyMock = vi.fn();
const rejectCompanyMock = vi.fn();
const hideJobMock = vi.fn();
const unhideJobMock = vi.fn();
const lockUserMock = vi.fn();
const unlockUserMock = vi.fn();

vi.mock('@/features/admin/actions', () => ({
  approveAdminCompanyAction: (...args: unknown[]) => approveCompanyMock(...args),
  rejectAdminCompanyAction: (...args: unknown[]) => rejectCompanyMock(...args),
  hideAdminJobAction: (...args: unknown[]) => hideJobMock(...args),
  unhideAdminJobAction: (...args: unknown[]) => unhideJobMock(...args),
  lockAdminUserAction: (...args: unknown[]) => lockUserMock(...args),
  unlockAdminUserAction: (...args: unknown[]) => unlockUserMock(...args),
}));

describe('Admin moderation (T07)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('AdminUsersClient disables self-lock and confirms locking another user', async () => {
    lockUserMock.mockResolvedValue({ ok: true, data: {} });

    render(
      <AdminUsersClient
        locale="en"
        currentUserId="admin-1"
        data={{
          data: [
            {
              id: 'admin-1',
              email: 'admin@example.com',
              name: 'Super Admin',
              role: Role.ADMIN,
              status: UserStatus.ACTIVE,
              company: null,
              createdAt: '2026-12-01T00:00:00Z',
            },
            {
              id: 'rec-1',
              email: 'rec@example.com',
              name: 'Recruiter Bob',
              role: Role.RECRUITER,
              status: UserStatus.ACTIVE,
              company: { id: 'c1', name: 'ACME' },
              createdAt: '2026-12-01T00:00:00Z',
            },
          ],
          meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
        }}
      />,
    );

    const lockButtons = screen.getAllByRole('button', { name: 'Lock Account' });
    expect(lockButtons[0]).toBeDisabled();
    expect(lockButtons[1]).toBeEnabled();

    fireEvent.click(lockButtons[1]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const dialogButtons = screen.getAllByRole('button', { name: 'Lock Account' });
    fireEvent.click(dialogButtons[dialogButtons.length - 1]);

    await waitFor(() => {
      expect(lockUserMock).toHaveBeenCalledWith('en', 'rec-1');
    });
  });

  it('AdminCompaniesClient rejects company with reason', async () => {
    rejectCompanyMock.mockResolvedValue({ ok: true, data: {} });

    render(
      <AdminCompaniesClient
        locale="en"
        data={{
          data: [
            {
              id: 'c1',
              status: CompanyStatus.PENDING,
              rejectReason: null,
              logoUrl: null,
              website: null,
              size: null,
              industryId: null,
              locationId: null,
              address: null,
              approvedAt: null,
              owner: { id: 'u1', email: 'u1@test.com', name: 'Owner' },
              translations: {
                vi: { name: 'ACME', slug: 'acme', description: null },
                en: null,
              },
              createdAt: '2026-12-01T00:00:00Z',
              updatedAt: '2026-12-01T00:00:00Z',
            },
          ],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reject / Revoke' }));
    fireEvent.change(screen.getByLabelText('Rejection reason'), {
      target: { value: 'Incomplete company details' },
    });

    const rejectButtons = screen.getAllByRole('button', { name: 'Reject / Revoke' });
    fireEvent.click(rejectButtons[rejectButtons.length - 1]);

    await waitFor(() => {
      expect(rejectCompanyMock).toHaveBeenCalledWith('en', 'c1', 'Incomplete company details');
    });
  });

  it('AdminJobsClient hides job with reason', async () => {
    hideJobMock.mockResolvedValue({ ok: true, data: {} });

    render(
      <AdminJobsClient
        locale="en"
        data={{
          data: [
            {
              id: 'j1',
              shortId: 'abc123',
              status: JobStatus.PUBLISHED,
              isHidden: false,
              hiddenReason: null,
              title: 'Intern React',
              titleEn: null,
              company: { id: 'c1', name: 'ACME' },
              expiresAt: null,
              publishedAt: null,
              createdAt: '2026-12-01T00:00:00Z',
              updatedAt: '2026-12-01T00:00:00Z',
            },
          ],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Hide Job' }));
    fireEvent.change(screen.getByLabelText('Reason for hiding'), {
      target: { value: 'Violates terms of service' },
    });

    const hideButtons = screen.getAllByRole('button', { name: 'Hide Job' });
    fireEvent.click(hideButtons[hideButtons.length - 1]);

    await waitFor(() => {
      expect(hideJobMock).toHaveBeenCalledWith('en', 'j1', 'Violates terms of service');
    });
  });
});
