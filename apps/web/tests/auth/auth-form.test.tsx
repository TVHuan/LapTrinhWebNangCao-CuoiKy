import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
vi.mock('@/features/auth/actions', () => ({ authenticate: vi.fn() }));
import { AuthForm } from '@/features/auth/components/auth-form';
import { authenticate } from '@/features/auth/actions';
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);
describe('authentication form feedback', () => {
  it('keeps name/email after a server error and focuses the linked error field', async () => {
    vi.mocked(authenticate).mockResolvedValue({
      error: 'Please check your email',
      fields: { email: 'Email already registered' },
    });
    const user = userEvent.setup();
    render(<AuthForm locale="en" kind="candidate" />);
    await user.type(screen.getByLabelText('Full name', { exact: true }), 'QA Candidate');
    await user.type(screen.getByLabelText('Email', { exact: true }), 'qa@example.test');
    await user.type(screen.getByLabelText('Password', { exact: true }), 'TestPass123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('alert');
    const email = screen.getByLabelText('Email', { exact: true });
    expect(email).toHaveValue('qa@example.test');
    expect(email).toHaveAccessibleDescription('Email already registered');
    expect(screen.getByLabelText('Full name', { exact: true })).toHaveValue('QA Candidate');
    await waitFor(() => expect(email).toHaveFocus());
  });
  it('keeps company details and links website validation to the website field', async () => {
    vi.mocked(authenticate).mockResolvedValue({ fields: { website: 'Please check your website' } });
    const user = userEvent.setup();
    render(<AuthForm locale="en" kind="recruiter" />);
    await user.type(screen.getByLabelText('Full name', { exact: true }), 'QA Recruiter');
    await user.type(screen.getByLabelText('Email', { exact: true }), 'hr@example.test');
    await user.type(screen.getByLabelText('Password', { exact: true }), 'TestPass123');
    await user.type(
      screen.getByLabelText('Company name (Vietnamese)', { exact: true }),
      'QA Company',
    );
    await user.type(screen.getByLabelText('Website', { exact: true }), 'https://example.test');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    const website = screen.getByLabelText('Website', { exact: true });
    await waitFor(() => expect(website).toHaveAttribute('aria-invalid', 'true'));
    expect(website).toHaveAccessibleDescription('Please check your website');
    expect(screen.getByLabelText('Company name (Vietnamese)', { exact: true })).toHaveValue(
      'QA Company',
    );
  });
});
