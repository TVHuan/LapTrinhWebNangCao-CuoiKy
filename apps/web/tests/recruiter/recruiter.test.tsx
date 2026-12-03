import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { ApplicationStatus, CompanyStatus } from '@ltwnc/shared';

import { ApplicationDetailClient } from '@/features/recruiter/applications/application-detail-client';
import { CompanyForm } from '@/features/recruiter/company/company-form';

const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: refreshMock }),
  usePathname: () => '/en/recruiter/company',
  useSearchParams: () => new URLSearchParams(),
}));

const updateCompanyMock = vi.fn();
const uploadLogoMock = vi.fn();

vi.mock('@/features/recruiter/company/actions', () => ({
  updateRecruiterCompanyAction: (...args: unknown[]) => updateCompanyMock(...args),
  uploadCompanyLogoAction: (...args: unknown[]) => uploadLogoMock(...args),
}));

const changeStatusMock = vi.fn();
const createNoteMock = vi.fn();
const getCvUrlMock = vi.fn();

vi.mock('@/features/recruiter/applications/actions', () => ({
  changeApplicationStatusAction: (...args: unknown[]) => changeStatusMock(...args),
  createApplicationNoteAction: (...args: unknown[]) => createNoteMock(...args),
  getFreshCvDownloadUrlAction: (...args: unknown[]) => getCvUrlMock(...args),
}));

describe('Recruiter flows (T03, T05)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('CompanyForm shows REJECTED reason and confirms before dropping existing English translation', async () => {
    updateCompanyMock.mockResolvedValue({ ok: true, data: {} });

    render(
      <CompanyForm
        locale="en"
        industries={[]}
        locations={[]}
        company={{
          id: 'c1',
          status: CompanyStatus.REJECTED,
          rejectReason: 'Missing tax code',
          logoUrl: null,
          website: 'https://acme.com',
          size: '11-50',
          industryId: null,
          locationId: null,
          address: 'Hanoi',
          approvedAt: null,
          translations: {
            vi: { name: 'Cong ty ACME', slug: 'cong-ty-acme', description: 'Mo ta' },
            en: { name: 'ACME Corp', slug: 'acme-corp', description: 'Desc' },
          },
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
        }}
      />,
    );

    expect(screen.getByText(/Missing tax code/)).toBeInTheDocument();

    const enCheckbox = screen.getByLabelText('Include English translation');
    fireEvent.click(enCheckbox);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
    expect(updateCompanyMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(updateCompanyMock).toHaveBeenCalledTimes(1);
    });
  });

  it('ApplicationDetailClient handles 409 status conflict by refreshing and appends internal note', async () => {
    changeStatusMock.mockResolvedValue({
      ok: false,
      error: {
        statusCode: 409,
        code: 'APPLICATION_STATUS_CONFLICT',
        message: 'Conflict',
        details: null,
      },
    });
    createNoteMock.mockResolvedValue({ ok: true, data: { id: 'note-1' } });

    render(
      <ApplicationDetailClient
        locale="en"
        application={{
          id: 'app-1',
          status: ApplicationStatus.SUBMITTED,
          submittedAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
          candidate: {
            name: 'Alice',
            email: 'alice@example.com',
            avatarUrl: null,
            headline: 'FE Intern',
          },
          cv: { id: 'cv-1', originalName: 'alice.pdf' },
          job: {
            id: 'job-1',
            shortId: 'abc123',
            locale: 'en',
            slug: 'fe-intern-abc123',
            title: 'FE Intern',
            company: { id: 'c1', locale: 'en', name: 'ACME', slug: 'acme', logoUrl: null },
          },
          coverLetter: 'Hello',
          profile: {
            basic: {
              headline: 'FE Intern',
              phone: null,
              dateOfBirth: null,
              locationId: null,
              about: 'Passionate about React',
              links: [],
            },
            education: [],
            skills: [],
            projects: [],
          },
          snapshotTakenAt: '2026-12-01T00:00:00Z',
          history: [],
          allowedTransitions: [ApplicationStatus.REVIEWING, ApplicationStatus.FAILED],
          notes: [],
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reviewing' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(refreshMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.change(screen.getByPlaceholderText('Add an internal note for your hiring team...'), {
      target: { value: 'Strong portfolio' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add Note' }));

    await waitFor(() => {
      expect(createNoteMock).toHaveBeenCalledWith('en', 'app-1', { content: 'Strong portfolio' });
    });
  });
});
