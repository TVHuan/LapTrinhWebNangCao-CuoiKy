import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
vi.mock('@/features/candidate/actions', () => ({ saveProfile: vi.fn() }));
import ProfileEditor from '@/features/candidate/profile-editor';
import { saveProfile, type ProfileState } from '@/features/candidate/actions';
import { ReduxProvider } from '@/providers/redux-provider';
import { draftKey } from '@/features/candidate/profile-draft';
import { profile, id } from '../platform/fixtures';
const renderEditor = (userId = 'candidate-a') =>
  render(
    <ReduxProvider>
      <ProfileEditor
        locale="en"
        userId={userId}
        profile={profile}
        skills={[{ id, slug: 'typescript', name: 'TypeScript' }]}
        locations={[]}
      />
    </ReduxProvider>,
  );
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});
afterEach(cleanup);
describe('profile wizard interactions', () => {
  it('shows saved progress and prevents editing or switching steps during a pending save', async () => {
    let finish!: (state: ProfileState) => void;
    vi.mocked(saveProfile).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const user = userEvent.setup();
    renderEditor();
    expect(screen.getByRole('progressbar', { name: 'Saved profile progress' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    await user.type(screen.getByLabelText('Professional headline *'), 'Frontend intern');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByLabelText('Professional headline *')).toBeDisabled();
    expect(screen.getByRole('button', { name: '2. Education' })).toBeDisabled();
    await act(async () =>
      finish({
        success: 'Saved',
        profile: {
          ...profile,
          basic: {
            headline: 'Frontend intern',
            phone: null,
            dateOfBirth: null,
            locationId: null,
            about: null,
            links: [],
          },
          completion: {
            ...profile.completion,
            percent: 25,
            missingRequired: ['EDUCATION', 'SKILLS'],
          },
        },
      }),
    );
    // Lưu xong tự sang bước kế tiếp.
    expect(screen.getByRole('button', { name: '2. Education' })).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(screen.getByRole('button', { name: '2. Education' })).toBeEnabled();
    expect(screen.getByRole('progressbar', { name: 'Saved profile progress' })).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
  });
  it('keeps a draft through steps and remounts', async () => {
    const user = userEvent.setup();
    const view = renderEditor();
    await user.type(screen.getByLabelText('Professional headline *'), 'Frontend intern');
    await waitFor(() =>
      expect(localStorage.getItem(draftKey('candidate-a'))).toContain('Frontend intern'),
    );
    await user.click(screen.getByRole('button', { name: '2. Education' }));
    await user.click(screen.getByRole('button', { name: '1. Basic information' }));
    expect(screen.getByLabelText('Professional headline *')).toHaveValue('Frontend intern');
    view.unmount();
    renderEditor();
    expect(screen.getByLabelText('Professional headline *')).toHaveValue('Frontend intern');
  });
  it('does not display another user draft', async () => {
    localStorage.setItem(
      draftKey('candidate-a'),
      JSON.stringify({
        userId: 'candidate-a',
        version: 1,
        steps: { basic: { headline: 'Private headline', links: [] } },
      }),
    );
    renderEditor('candidate-b');
    expect(screen.getByLabelText('Professional headline *')).toHaveValue('');
  });
  it('edits repeatable education and selects a skill level', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole('button', { name: '2. Education' }));
    await user.click(screen.getByRole('button', { name: '+ Add education' }));
    await user.type(screen.getByLabelText('School *'), 'University');
    await user.click(screen.getByRole('button', { name: '3. Skills' }));
    await user.click(screen.getByLabelText('TypeScript', { exact: true }));
    await user.click(screen.getByLabelText('TypeScript level'));
    await user.click(screen.getByRole('option', { name: '4/5' }));
    await waitFor(() =>
      expect(localStorage.getItem(draftKey('candidate-a'))).toContain('"level":4'),
    );
  });
  it('retains a draft and renders async field feedback when saving fails', async () => {
    vi.mocked(saveProfile).mockResolvedValue({
      error: 'Please review the highlighted fields.',
      fields: { headline: 'Use a longer headline' },
    });
    const user = userEvent.setup();
    renderEditor();
    await user.type(screen.getByLabelText('Professional headline *'), 'X');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Please review the highlighted fields.');
    expect(screen.getByLabelText('Professional headline *')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await waitFor(() =>
      expect(localStorage.getItem(draftKey('candidate-a'))).toContain('"headline":"X"'),
    );
    await waitFor(() => expect(screen.getByLabelText('Professional headline *')).toHaveFocus());
  });
  it('focuses a select error only after the pending form becomes editable', async () => {
    let finish!: (state: ProfileState) => void;
    vi.mocked(saveProfile).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const user = userEvent.setup();
    renderEditor();
    await user.type(screen.getByLabelText('Professional headline *'), 'Frontend intern');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByLabelText('Location')).toBeDisabled();
    await act(async () =>
      finish({
        error: 'Review your location',
        fields: { locationId: 'Choose an available location' },
      }),
    );
    const location = screen.getByLabelText('Location');
    await waitFor(() => expect(location).toHaveFocus());
    expect(location).toBeEnabled();
    expect(location).toHaveAccessibleDescription('Choose an available location');
    expect(screen.getByLabelText('Professional headline *')).toHaveValue('Frontend intern');
  });
  it('attaches nested technology and description errors to their project fields', async () => {
    vi.mocked(saveProfile).mockResolvedValue({
      error: 'Please review the highlighted fields.',
      fields: {
        'items.0.techStack.0': 'Technology must be at most 50 characters',
        'items.0.description': 'Description is too long',
      },
    });
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole('button', { name: '4. Projects (optional)' }));
    await user.click(screen.getByRole('button', { name: '+ Add project' }));
    await user.type(screen.getByLabelText('Project name *'), 'Portfolio');
    await user.type(screen.getByLabelText('Technologies (comma-separated)'), 'TypeScript');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    const technology = screen.getByLabelText('Technologies (comma-separated)');
    await waitFor(() => expect(technology).toHaveFocus());
    expect(technology).toHaveAccessibleDescription('Technology must be at most 50 characters');
    expect(screen.getByLabelText('Description')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Description')).toHaveAccessibleDescription(
      'Description is too long',
    );
  });
  it('clears only the saved draft and preserves the new server value', async () => {
    vi.mocked(saveProfile).mockResolvedValue({
      success: 'Saved to your account.',
      profile: {
        ...profile,
        basic: {
          headline: 'Frontend intern',
          phone: null,
          dateOfBirth: null,
          locationId: null,
          about: null,
          links: [],
        },
      },
    });
    const user = userEvent.setup();
    renderEditor();
    await user.type(screen.getByLabelText('Professional headline *'), 'Frontend intern');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(screen.getByText('Saved to your account.')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: '1. Basic information' }));
    expect(screen.getByLabelText('Professional headline *')).toHaveValue('Frontend intern');
    expect(JSON.parse(localStorage.getItem(draftKey('candidate-a'))!).steps.basic).toBeUndefined();
  });
});

it('renders the profile form in the server HTML without an editor loading gate', () => {
  const html = renderToString(
    <ProfileEditor
      locale="en"
      userId="server-candidate"
      profile={profile}
      skills={[]}
      locations={[]}
    />,
  );
  expect(html).toContain('Professional headline');
  expect(html).not.toContain('Đang tải / Loading');
  expect(html).toContain('Basic information');
});
it('switches all four local steps immediately, preserving drafts without saving or loading', () => {
  const view = renderEditor();
  fireEvent.change(screen.getByLabelText('Professional headline *'), {
    target: { value: 'Unsaved local headline' },
  });
  for (const label of [
    '2. Education',
    '3. Skills',
    '4. Projects (optional)',
    '1. Basic information',
  ]) {
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(screen.getByRole('button', { name: label })).toHaveAttribute('aria-current', 'step');
    expect(view.container.querySelector('[aria-busy=true]')).toBeNull();
    expect(screen.queryByText('Đang tải / Loading…')).toBeNull();
  }
  expect(saveProfile).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Professional headline *')).toHaveValue('Unsaved local headline');
});
