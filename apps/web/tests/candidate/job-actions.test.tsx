import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('@/features/candidate/job-context-client', () => ({ fetchJobContext: vi.fn() }));
vi.mock('@/features/candidate/actions', () => ({
  candidateAction: vi.fn(),
}));
vi.mock('@/features/ai/actions', () => ({
  evaluateCvAction: vi.fn(),
  evaluateJobMatchAction: vi.fn(),
  evaluateJobMatchUploadAction: vi.fn(),
}));
vi.mock('@/features/candidate/action-form', () => ({
  ActionForm: ({
    label,
    children,
    operation,
  }: {
    label: string;
    children?: React.ReactNode;
    operation: string;
  }) => (
    <form aria-label={operation}>
      {children}
      <button>{label}</button>
    </form>
  ),
}));
import { fetchJobContext } from '@/features/candidate/job-context-client';
import { JobActions } from '@/features/candidate/job-actions';
import { job, id } from '../platform/fixtures';

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

describe('personalized job actions', () => {
  it('shows the API match score, matched skill names, and Apply now button', async () => {
    vi.mocked(fetchJobContext).mockResolvedValue({
      role: 'CANDIDATE',
      canApply: true,
      matchScore: 80,
      matchedSkillIds: [id],
      cvs: [],
    });
    render(<JobActions locale="en" job={job} />);
    expect(await screen.findByRole('region', { name: 'Skill match' })).toHaveTextContent('80%');
    expect(screen.getByText('TypeScript')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply now' })).toBeInTheDocument();
  });

  it('keeps a zero match score visible and offers skill editing', async () => {
    vi.mocked(fetchJobContext).mockResolvedValue({
      role: 'CANDIDATE',
      matchScore: 0,
      matchedSkillIds: [],
      cvs: [],
    });
    render(<JobActions locale="en" job={job} />);
    expect(await screen.findByRole('region', { name: 'Skill match' })).toHaveTextContent('0%');
    expect(screen.getByRole('link', { name: /Update skills/ })).toHaveAttribute(
      'href',
      '/en/candidate/profile?step=skills',
    );
  });

  it('blocks applying when the live context says the cached job has closed', async () => {
    vi.mocked(fetchJobContext).mockResolvedValue({
      role: 'CANDIDATE',
      isAcceptingApplications: false,
      canApply: true,
      cvs: [],
    });
    render(<JobActions locale="en" job={job} />);
    await screen.findByText('This opportunity is no longer accepting applications.');
    expect(screen.queryByRole('button', { name: 'Apply now' })).not.toBeInTheDocument();
  });

  it('allows opening TopCV-style apply modal with upload/online CV even without a complete profile', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchJobContext).mockResolvedValue({
      role: 'CANDIDATE',
      canApply: false,
      cvs: [],
      cvDocuments: [
        {
          id: 'doc-1',
          title: 'CV Frontend Online',
          mode: 'TEMPLATE',
          templateKey: 'modern-emerald',
          updatedAt: '2026-12-08T00:00:00.000Z',
          publishedCvFileId: null,
        },
      ],
    });
    render(<JobActions locale="en" job={{ ...job, title: 'Frontend Intern' }} />);
    await user.click(await screen.findByRole('button', { name: 'Apply now' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('CV Frontend Online')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose CV' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit application' })).toBeInTheDocument();
  });
});
