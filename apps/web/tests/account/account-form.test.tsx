import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
vi.mock('@/features/account/actions', () => ({ updateAccount: vi.fn() }));
const searchParams = { current: new URLSearchParams() };
vi.mock('next/navigation', () => ({ useSearchParams: () => searchParams.current }));
import { AccountForm } from '@/features/account/account-form';
import { updateAccount } from '@/features/account/actions';
import type { MutationState } from '@/features/candidate/actions';
import { authResponse } from '../platform/fixtures';
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);
describe('account form feedback', () => {
  it('retains edited name/language after a failed save and focuses the field with a server error', async () => {
    vi.mocked(updateAccount).mockResolvedValue({
      error: 'Check your name',
      fields: { name: 'This name is invalid' },
    });
    const user = userEvent.setup();
    render(<AccountForm locale="en" kind="profile" user={authResponse.user} />);
    const name = screen.getByLabelText('Full name', { exact: true });
    await user.clear(name);
    await user.type(name, 'Updated QA Name');
    await user.click(screen.getByLabelText('Email and notification language', { exact: true }));
    await user.click(screen.getByRole('option', { name: 'English' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('alert');
    expect(name).toHaveValue('Updated QA Name');
    expect(name).toHaveAccessibleDescription('This name is invalid');
    expect(
      screen.getByLabelText('Email and notification language', { exact: true }),
    ).toHaveTextContent('English');
    await waitFor(() => expect(name).toHaveFocus());
  });
  it('blocks edits while a mutation is pending, then allows them again', async () => {
    let finish!: (state: MutationState) => void;
    vi.mocked(updateAccount).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const user = userEvent.setup();
    render(<AccountForm locale="en" kind="profile" user={authResponse.user} />);
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByLabelText('Full name', { exact: true })).toBeDisabled();
    await act(async () => finish({ success: 'Saved' }));
    expect(screen.getByLabelText('Full name', { exact: true })).toBeEnabled();
  });
  it('links password error text without changing the field name', async () => {
    vi.mocked(updateAccount).mockResolvedValue({
      error: 'Check your password',
      fields: { currentPassword: 'Incorrect password' },
    });
    const user = userEvent.setup();
    render(<AccountForm locale="en" kind="password" user={authResponse.user} />);
    await user.type(screen.getByLabelText('Current password', { exact: true }), 'OldPass123');
    await user.type(screen.getByLabelText('New password', { exact: true }), 'NewPass456');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('alert');
    expect(screen.getByLabelText('Current password', { exact: true })).toHaveAccessibleDescription(
      'Incorrect password',
    );
  });
  it('shows the password success message after the post-change redirect', () => {
    searchParams.current = new URLSearchParams('passwordChanged=1');
    render(<AccountForm locale="vi" kind="password" user={authResponse.user} />);
    expect(screen.getByRole('status')).toHaveTextContent('Đã đổi mật khẩu');
    searchParams.current = new URLSearchParams();
  });
});
