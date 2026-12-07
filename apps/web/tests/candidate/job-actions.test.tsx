import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
vi.mock('@/features/candidate/job-context-client', () => ({ fetchJobContext: vi.fn() }));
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
  it('shows the API match score and matched skill names', async () => {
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
    expect(screen.getByRole('link', { name: 'Upload CV' })).toBeInTheDocument();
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
    expect(screen.queryByRole('link', { name: 'Upload CV' })).not.toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'apply' })).not.toBeInTheDocument();
  });
  it('links to the missing step and keeps the original job destination', async () => {
    vi.mocked(fetchJobContext).mockResolvedValue({
      role: 'CANDIDATE',
      canApply: false,
      missingStep: 'education',
      cvs: [],
    });
    render(<JobActions locale="en" job={job} />);
    const link = await screen.findByRole('link', { name: 'Complete your profile to apply' });
    const query = new URL(link.getAttribute('href')!, 'http://localhost').searchParams;
    expect(query.get('step')).toBe('education');
    expect(query.get('returnTo')).toBe(`/en/jobs/${job.slug}`);
  });
});
