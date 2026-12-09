import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { CompanyStatus, JobStatus, Role, UserStatus } from '@ltwnc/shared';

import { AdminCompaniesClient } from '@/features/admin/components/admin-companies-client';
import { AdminDashboardClient } from '@/features/admin/components/admin-dashboard-client';
import { AdminJobsClient } from '@/features/admin/components/admin-jobs-client';
import { AdminUsersClient } from '@/features/admin/components/admin-users-client';
import enAdmin from '@/messages/en/admin.json';

import type { AdminCompany, AdminJob, AdminStats, AdminUser } from '@ltwnc/shared';

const pushMock = vi.fn();
const refreshMock = vi.fn();
let searchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
  usePathname: () => '/en/admin/companies',
  useSearchParams: () => searchParams,
}));

const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: { error: (...a: unknown[]) => toastError(...a), success: vi.fn() },
}));

const actions = {
  approve: vi.fn(),
  reject: vi.fn(),
  hide: vi.fn(),
  unhide: vi.fn(),
  lock: vi.fn(),
  unlock: vi.fn(),
};
vi.mock('@/features/admin/actions', () => ({
  approveAdminCompanyAction: (...a: unknown[]) => actions.approve(...a),
  rejectAdminCompanyAction: (...a: unknown[]) => actions.reject(...a),
  hideAdminJobAction: (...a: unknown[]) => actions.hide(...a),
  unhideAdminJobAction: (...a: unknown[]) => actions.unhide(...a),
  lockAdminUserAction: (...a: unknown[]) => actions.lock(...a),
  unlockAdminUserAction: (...a: unknown[]) => actions.unlock(...a),
}));

const meta = { page: 1, limit: 20, total: 1, totalPages: 1 };
const failure = (message: string) => ({
  ok: false,
  error: { statusCode: 409, code: 'CONFLICT', message, details: null },
});

function company(overrides: Partial<AdminCompany> = {}): AdminCompany {
  return {
    id: 'c1',
    status: CompanyStatus.PENDING,
    rejectReason: null,
    logoUrl: null,
    website: 'https://acme.example',
    size: null,
    industryId: null,
    locationId: null,
    address: '1 Main St',
    approvedAt: null,
    owner: { id: 'u1', email: 'owner@acme.example', name: 'Owner' },
    translations: {
      vi: { name: 'ACME VN', slug: 'acme', description: '**Mo ta** cong ty' },
      en: { name: 'ACME EN', slug: 'acme-en', description: null },
    },
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    ...overrides,
  } as AdminCompany;
}

function job(overrides: Partial<AdminJob> = {}): AdminJob {
  return {
    id: 'j1',
    shortId: 'abc123',
    status: JobStatus.PUBLISHED,
    isHidden: false,
    hiddenReason: null,
    title: 'Intern React',
    titleEn: 'React Intern',
    company: { id: 'c1', name: 'ACME' },
    expiresAt: null,
    publishedAt: null,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    ...overrides,
  } as AdminJob;
}

function user(overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    id: 'u2',
    email: 'locked@example.com',
    name: 'Locked Lucy',
    role: Role.CANDIDATE,
    status: UserStatus.LOCKED,
    company: null,
    createdAt: '2026-12-01T00:00:00Z',
    ...overrides,
  } as AdminUser;
}

beforeEach(() => {
  vi.clearAllMocks();
  searchParams = new URLSearchParams();
});

describe('AdminCompaniesClient', () => {
  it('reject requires a reason of at least 5 characters before calling the action', async () => {
    actions.reject.mockResolvedValue({ ok: true, data: {} });
    render(<AdminCompaniesClient locale="en" data={{ data: [company()], meta }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Reject / Revoke' }));
    const dialog = screen.getByRole('dialog', { name: enAdmin.companies.rejectTitle });
    const confirm = within(dialog).getByRole('button', { name: 'Reject / Revoke' });

    fireEvent.click(confirm);
    expect(within(dialog).getByRole('alert')).toHaveTextContent(enAdmin.reasonTooShort);
    expect(within(dialog).getByLabelText('Rejection reason')).toHaveAttribute(
      'aria-invalid',
      'true',
    );

    fireEvent.change(within(dialog).getByLabelText('Rejection reason'), {
      target: { value: '  abc  ' },
    });
    expect(within(dialog).queryByRole('alert')).toBeNull();
    fireEvent.click(confirm);
    expect(within(dialog).getByRole('alert')).toHaveTextContent(enAdmin.reasonTooShort);
    expect(actions.reject).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText('Rejection reason'), {
      target: { value: '  Fake tax code  ' },
    });
    fireEvent.click(confirm);
    await waitFor(() => expect(actions.reject).toHaveBeenCalledWith('en', 'c1', 'Fake tax code'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it('cancelling reject clears the reason and error', () => {
    render(<AdminCompaniesClient locale="en" data={{ data: [company()], meta }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Reject / Revoke' }));
    let dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Rejection reason'), {
      target: { value: 'abc' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reject / Revoke' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reject / Revoke' }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText('Rejection reason')).toHaveValue('');
    expect(within(dialog).queryByRole('alert')).toBeNull();
  });

  it('approve asks for confirmation and keeps the dialog open on backend error', async () => {
    actions.approve.mockResolvedValueOnce(failure('Already approved'));
    actions.approve.mockResolvedValueOnce({ ok: true, data: {} });
    render(<AdminCompaniesClient locale="en" data={{ data: [company()], meta }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    const dialog = screen.getByRole('dialog', { name: enAdmin.companies.approveConfirmTitle });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Approve' }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Already approved'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(actions.approve).toHaveBeenLastCalledWith('en', 'c1');
  });

  it('shows only the actions valid for each status and opens the detail modal', () => {
    render(
      <AdminCompaniesClient
        locale="en"
        data={{
          data: [
            company({ id: 'a', status: CompanyStatus.APPROVED }),
            company({
              id: 'r',
              status: CompanyStatus.REJECTED,
              rejectReason: 'Fake documents',
              translations: {
                vi: { name: 'Rejected Co', slug: 'r', description: null },
                en: null,
              },
            }),
          ],
          meta: { ...meta, totalPages: 3 },
        }}
      />,
    );

    const [approvedRow, rejectedRow] = screen.getAllByRole('row').slice(1);
    expect(within(approvedRow).queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(within(approvedRow).getByRole('button', { name: 'Reject / Revoke' })).toBeVisible();
    expect(within(rejectedRow).queryByRole('button', { name: 'Reject / Revoke' })).toBeNull();
    expect(within(rejectedRow).getByText('Fake documents')).toBeInTheDocument();

    fireEvent.click(within(approvedRow).getByRole('button', { name: 'ACME VN' }));
    const detail = screen.getByRole('dialog', { name: 'ACME VN' });
    expect(within(detail).getByText('https://acme.example')).toBeInTheDocument();
    expect(within(detail).getByText('Mo ta').tagName).toBe('STRONG');
    expect(within(detail).getByText('EN: ACME EN')).toBeInTheDocument();
    fireEvent.click(within(detail).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(pushMock).toHaveBeenCalledWith('/en/admin/companies?page=2', { scroll: false });
  });
});

describe('AdminJobsClient', () => {
  it('hide validates the reason client-side, then sends the trimmed reason', async () => {
    actions.hide.mockResolvedValue({ ok: true, data: {} });
    render(<AdminJobsClient locale="en" data={{ data: [job()], meta }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Hide Job' }));
    const dialog = screen.getByRole('dialog', { name: enAdmin.jobs.hideTitle });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Hide Job' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(enAdmin.reasonTooShort);
    expect(actions.hide).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText('Reason for hiding'), {
      target: { value: ' Scam posting ' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Hide Job' }));
    await waitFor(() => expect(actions.hide).toHaveBeenCalledWith('en', 'j1', 'Scam posting'));
  });

  it('hidden jobs show the reason and can be unhidden after confirmation', async () => {
    actions.unhide.mockResolvedValueOnce(failure('Job deleted'));
    actions.unhide.mockResolvedValueOnce({ ok: true, data: {} });
    render(
      <AdminJobsClient
        locale="en"
        data={{ data: [job({ isHidden: true, hiddenReason: 'Spam' })], meta }}
      />,
    );

    expect(screen.getByText('Spam')).toBeInTheDocument();
    expect(screen.getByText('React Intern')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hide Job' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Unhide Job' }));
    const dialog = screen.getByRole('dialog', { name: enAdmin.jobs.unhideConfirmTitle });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Unhide Job' }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Job deleted'));

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Unhide Job' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it('filter bar pushes query params and resets page', () => {
    searchParams = new URLSearchParams('page=4');
    render(<AdminJobsClient locale="en" data={{ data: [], meta }} />);

    expect(screen.getByText('No data available')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Visibility'));
    fireEvent.click(screen.getByRole('option', { name: 'Hidden only' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/admin/companies?hidden=true', { scroll: false });

    fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: '  react ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/admin/companies?q=react', { scroll: false });

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/admin/companies', { scroll: false });
    expect(screen.getByPlaceholderText('Search')).toHaveValue('');
  });
});

describe('AdminUsersClient', () => {
  it('marks the current admin, disables self-lock and unlocks locked users with confirmation', async () => {
    actions.unlock.mockResolvedValueOnce(failure('User missing'));
    actions.unlock.mockResolvedValueOnce({ ok: true, data: {} });
    render(
      <AdminUsersClient
        locale="en"
        currentUserId="admin-1"
        data={{
          data: [
            user({
              id: 'admin-1',
              name: 'Me Admin',
              role: Role.ADMIN,
              status: UserStatus.ACTIVE,
            }),
            user(),
          ],
          meta,
        }}
      />,
    );

    const selfRow = screen.getByText('Me Admin').closest('tr')!;
    expect(within(selfRow).getByText('You')).toBeInTheDocument();
    expect(within(selfRow).getByRole('button', { name: 'Lock Account' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }));
    const dialog = screen.getByRole('dialog', { name: enAdmin.users.unlockConfirmTitle });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Unlock' }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('User missing'));

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Unlock' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(actions.unlock).toHaveBeenLastCalledWith('en', 'u2');
  });

  it('lock failure (e.g. backend refuses) is toasted and the dialog stays open', async () => {
    actions.lock.mockResolvedValue(failure('Cannot lock your own account'));
    render(
      <AdminUsersClient
        locale="en"
        currentUserId="admin-1"
        data={{ data: [user({ status: UserStatus.ACTIVE })], meta }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Lock Account' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Lock Account' }));
    const buttons = within(screen.getByRole('dialog')).getAllByRole('button', {
      name: 'Lock Account',
    });
    fireEvent.click(buttons[buttons.length - 1]);
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Cannot lock your own account'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('AdminDashboardClient', () => {
  it('renders stats, charts, top companies and switches the date range', async () => {
    const stats: AdminStats = {
      days: 30,
      jobsByStatus: { DRAFT: 1, PUBLISHED: 5, CLOSED: 2, hidden: 3 },
      applicationsByStatus: { SUBMITTED: 9 },
      applicationsPerDay: [{ date: '2026-12-01', count: 4 }],
      topCompanies: [{ id: 'c1', name: 'ACME', applicationCount: 12 }],
      pendingCompanies: 6,
    } as AdminStats;

    render(<AdminDashboardClient locale="en" stats={stats} />);

    expect(screen.getByText('Pending companies').parentElement?.parentElement).toHaveTextContent(
      '6',
    );
    expect(screen.getByText('ACME')).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Daily applications' })).toHaveTextContent(
      '01/12/2026',
    );

    const range = screen.getByLabelText('Date range');
    expect(range).toHaveTextContent('30 days');
    fireEvent.click(range);
    fireEvent.click(screen.getByRole('option', { name: '90 days' }));
    expect(pushMock).toHaveBeenCalledWith('/en/admin/companies?days=90', { scroll: false });
  });
});
