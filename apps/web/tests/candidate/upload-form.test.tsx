import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@/features/candidate/actions', () => ({ candidateAction: vi.fn() }));
import { ActionForm } from '@/features/candidate/action-form';
import { candidateAction, type MutationState } from '@/features/candidate/actions';
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(candidateAction).mockResolvedValue({ success: 'Uploaded' });
});
afterEach(cleanup);
const form = () =>
  render(
    <ActionForm locale="en" operation="cv-upload" label="Upload">
      <label>
        CV
        <input type="file" name="file" accept="application/pdf" />
      </label>
    </ActionForm>,
  );
describe('browser CV validation', () => {
  it('keeps the selected CV and cover letter after a rejected application', async () => {
    vi.mocked(candidateAction).mockResolvedValue({ error: 'This opportunity just closed' });
    const user = userEvent.setup();
    render(
      <ActionForm
        locale="en"
        operation="apply"
        id="11111111-1111-4111-8111-111111111111"
        label="Apply"
      >
        <label>
          CV
          <select name="cvFileId" defaultValue="first">
            <option value="first">First CV</option>
            <option value="second">Second CV</option>
          </select>
        </label>
        <label>
          Cover letter
          <textarea name="coverLetter" />
        </label>
      </ActionForm>,
    );
    await user.selectOptions(screen.getByLabelText('CV'), 'second');
    await user.type(screen.getByLabelText('Cover letter'), 'I would like to join your team.');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await screen.findByRole('alert');
    expect(screen.getByLabelText('CV')).toHaveValue('second');
    expect(screen.getByLabelText('Cover letter')).toHaveValue('I would like to join your team.');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus());
  });
  it('locks upload fields, retains the file on failure and permits native reset on success', async () => {
    let finish!: (state: MutationState) => void;
    vi.mocked(candidateAction).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const user = userEvent.setup();
    form();
    const input = screen.getByLabelText('CV') as HTMLInputElement;
    const file = new File(['%PDF-'], 'cv.pdf', { type: 'application/pdf' });
    await user.upload(input, file);
    await user.click(screen.getByRole('button', { name: 'Upload' }));
    expect(input).toBeDisabled();
    await act(async () => finish({ error: 'Storage is unavailable' }));
    expect(input).toBeEnabled();
    expect(input.files?.[0]).toBe(file);
    const nativeReset = vi.fn((event: Event) => expect(event.defaultPrevented).toBe(false));
    document.addEventListener('reset', nativeReset, { once: true });
    await user.click(screen.getByRole('button', { name: 'Upload' }));
    await act(async () => finish({ success: 'Uploaded' }));
    expect(screen.getByRole('status')).toHaveTextContent('Uploaded');
    expect(nativeReset).toHaveBeenCalledTimes(1);
  });
  it('preserves the original job when a profile-incomplete response directs the user to a missing step', async () => {
    vi.mocked(candidateAction).mockResolvedValue({
      error: 'Complete your profile',
      profileIncomplete: true,
      missingStep: 'skills',
    });
    const user = userEvent.setup();
    render(
      <ActionForm
        locale="en"
        operation="apply"
        id="11111111-1111-4111-8111-111111111111"
        label="Apply"
        profileReturnTo="/en/jobs/frontend-intern"
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    const link = await screen.findByRole('link', { name: /My profile/ });
    const query = new URL(link.getAttribute('href')!, 'http://localhost').searchParams;
    expect(query.get('step')).toBe('skills');
    expect(query.get('returnTo')).toBe('/en/jobs/frontend-intern');
  });
  it('blocks oversized PDFs before the server action receives the body', async () => {
    const user = userEvent.setup();
    form();
    await user.upload(
      screen.getByLabelText('CV'),
      new File(['x'.repeat(5 * 1024 * 1024 + 1)], 'oversize.pdf', { type: 'application/pdf' }),
    );
    await user.click(screen.getByRole('button', { name: 'Upload' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('up to 5 MB');
    expect(candidateAction).not.toHaveBeenCalled();
  });
  it('allows a valid PDF to reach the authenticated action', async () => {
    const user = userEvent.setup();
    form();
    await user.upload(
      screen.getByLabelText('CV'),
      new File(['%PDF-'], 'cv.pdf', { type: 'application/pdf' }),
    );
    await user.click(screen.getByRole('button', { name: 'Upload' }));
    await waitFor(() => expect(candidateAction).toHaveBeenCalledTimes(1));
  });
});
