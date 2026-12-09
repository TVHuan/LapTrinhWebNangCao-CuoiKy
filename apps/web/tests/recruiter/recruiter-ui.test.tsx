import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { ApplicationStatus, CompanyStatus, JobStatus, WorkMode } from '@ltwnc/shared';

import { ApplicationDetailClient } from '@/features/recruiter/applications/application-detail-client';
import { JobApplicationsClient } from '@/features/recruiter/applications/job-applications-client';
import { CompanyForm } from '@/features/recruiter/company/company-form';
import { RecruiterDashboardClient } from '@/features/recruiter/dashboard/recruiter-dashboard-client';
import { JobForm } from '@/features/recruiter/jobs/job-form';
import { JobsListClient } from '@/features/recruiter/jobs/jobs-list-client';
import enRecruiter from '@/messages/en/recruiter.json';

import type {
  RecruiterApplication,
  RecruiterCompany,
  RecruiterJob,
  RecruiterJobListItem,
} from '@ltwnc/shared';

const pushMock = vi.fn();
const refreshMock = vi.fn();
let searchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
  usePathname: () => '/en/recruiter/jobs',
  useSearchParams: () => searchParams,
}));

const toastError = vi.fn();
const toastSuccess = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    error: (...args: unknown[]) => toastError(...args),
    success: (...args: unknown[]) => toastSuccess(...args),
  },
}));

const jobActions = {
  create: vi.fn(),
  update: vi.fn(),
  publish: vi.fn(),
  close: vi.fn(),
  remove: vi.fn(),
  reopen: vi.fn(),
};
vi.mock('@/features/recruiter/jobs/actions', () => ({
  createRecruiterJobAction: (...a: unknown[]) => jobActions.create(...a),
  updateRecruiterJobAction: (...a: unknown[]) => jobActions.update(...a),
  publishRecruiterJobAction: (...a: unknown[]) => jobActions.publish(...a),
  closeRecruiterJobAction: (...a: unknown[]) => jobActions.close(...a),
  deleteRecruiterJobAction: (...a: unknown[]) => jobActions.remove(...a),
  reopenRecruiterJobAction: (...a: unknown[]) => jobActions.reopen(...a),
}));

const updateCompanyMock = vi.fn();
const uploadLogoMock = vi.fn();
vi.mock('@/features/recruiter/company/actions', () => ({
  updateRecruiterCompanyAction: (...a: unknown[]) => updateCompanyMock(...a),
  uploadCompanyLogoAction: (...a: unknown[]) => uploadLogoMock(...a),
}));

const changeStatusMock = vi.fn();
const createNoteMock = vi.fn();
const getCvUrlMock = vi.fn();
vi.mock('@/features/recruiter/applications/actions', () => ({
  changeApplicationStatusAction: (...a: unknown[]) => changeStatusMock(...a),
  createApplicationNoteAction: (...a: unknown[]) => createNoteMock(...a),
  getFreshCvDownloadUrlAction: (...a: unknown[]) => getCvUrlMock(...a),
}));

const SKILL_A = '11111111-1111-4111-8111-111111111111';
const SKILL_B = '22222222-2222-4222-8222-222222222222';
const skillsCatalog = [
  { id: SKILL_A, name: 'React', slug: 'react' },
  { id: SKILL_B, name: 'Node.js', slug: 'nodejs' },
] as never[];

function makeJob(overrides: Partial<RecruiterJob> = {}): RecruiterJob {
  return {
    id: 'job-1',
    shortId: 'abc123',
    status: JobStatus.DRAFT,
    isHidden: false,
    hiddenReason: null,
    workMode: WorkMode.ONSITE,
    isPaid: false,
    salaryMin: null,
    salaryMax: null,
    currency: 'VND',
    locationId: null,
    address: null,
    quantity: 1,
    expiresAt: null,
    publishedAt: null,
    closedAt: null,
    skills: [],
    translations: {
      vi: {
        title: 'Thuc tap React',
        slug: 'thuc-tap-react-abc123',
        description: '## Mo ta\n- **React** hooks',
        requirements: null,
        benefits: null,
      },
      en: null,
    },
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    ...overrides,
  } as RecruiterJob;
}

function makeCompany(overrides: Partial<RecruiterCompany> = {}): RecruiterCompany {
  return {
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
    translations: {
      vi: { name: 'Cong ty ACME', slug: 'cong-ty-acme', description: null },
      en: null,
    },
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    ...overrides,
  } as RecruiterCompany;
}

function makeApplication(overrides: Partial<RecruiterApplication> = {}): RecruiterApplication {
  return {
    id: 'app-1',
    status: ApplicationStatus.REVIEWING,
    submittedAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    candidate: { name: 'Alice', email: 'alice@example.com', avatarUrl: null, headline: null },
    cv: { id: 'cv-1', originalName: 'alice.pdf' },
    job: { id: 'job-1', title: 'FE Intern' },
    coverLetter: null,
    profile: {
      basic: null,
      education: [{ school: 'HUST', major: 'CS', startDate: '2022-09', endDate: null }],
      skills: [{ skillId: SKILL_A, name: 'React', level: 4 }],
      projects: [{ name: 'Portfolio', description: 'Next.js site' }],
    },
    snapshotTakenAt: '2026-12-01T00:00:00Z',
    history: [
      { toStatus: ApplicationStatus.REVIEWING, changedAt: '2026-12-02T00:00:00Z', note: 'Seen' },
    ],
    allowedTransitions: [ApplicationStatus.INTERVIEW, ApplicationStatus.FAILED],
    notes: [
      {
        id: 'n1',
        content: 'Existing internal note',
        author: { id: 'r1', name: 'Recruiter Bob' },
        createdAt: '2026-12-02T00:00:00Z',
      },
      { id: 'n2', content: 'Orphan note', author: null, createdAt: '2026-12-02T00:00:00Z' },
    ],
    ...overrides,
  } as unknown as RecruiterApplication;
}

function futureLocal(): string {
  const d = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00`;
}

async function chooseDeadline(value: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Application Deadline · date' }));
  await screen.findByRole('grid', {}, { timeout: 15000 });
  const day = value.slice(0, 10);
  let dayButton = document.querySelector<HTMLButtonElement>(`[data-day="${day}"] button`);
  if (!dayButton) {
    fireEvent.click(screen.getByRole('button', { name: /next month/i }));
    dayButton = document.querySelector<HTMLButtonElement>(`[data-day="${day}"] button`);
  }
  expect(dayButton).not.toBeNull();
  fireEvent.click(dayButton!);
  fireEvent.change(screen.getByLabelText('Application Deadline · time'), {
    target: { value: value.slice(11) },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  searchParams = new URLSearchParams();
});

describe('JobForm (T04/T09)', () => {
  it('creates a draft with normalized payload and navigates to the edit page', async () => {
    jobActions.create.mockResolvedValue({ ok: true, data: { id: 'job-new' } });
    render(
      <JobForm
        locale="en"
        skillsCatalog={skillsCatalog}
        locations={[]}
        workModes={[
          { id: 'wm-onsite', code: WorkMode.ONSITE, name: 'On-site' },
          { id: 'wm-remote', code: WorkMode.REMOTE, name: 'Remote' },
        ]}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Create Job' })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Work Mode'));
    expect(screen.getByRole('option', { name: 'Remote' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: 'On-site' }));

    fireEvent.change(screen.getByLabelText('Title (VI)'), {
      target: { value: '  Thuc tap Node  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'React' }));
    fireEvent.click(screen.getByRole('button', { name: 'Required' }));
    expect(screen.getByRole('button', { name: 'Preferred' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }));

    await waitFor(() => expect(jobActions.create).toHaveBeenCalledTimes(1));
    const [locale, payload] = jobActions.create.mock.calls[0];
    expect(locale).toBe('en');
    expect(payload).toMatchObject({
      workMode: WorkMode.ONSITE,
      isPaid: false,
      salaryMin: null,
      salaryMax: null,
      expiresAt: null,
      skills: [{ skillId: SKILL_A, isRequired: false }],
      translations: { vi: { title: 'Thuc tap Node', description: null }, en: null },
    });
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith('/en/recruiter/jobs/job-new/edit'));
  });

  it('blocks submit on client validation and shows server field errors', async () => {
    render(<JobForm locale="en" skillsCatalog={skillsCatalog} locations={[]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByLabelText('Title (VI)')).toHaveAttribute('aria-invalid', 'true');
    expect(jobActions.create).not.toHaveBeenCalled();

    jobActions.create.mockResolvedValue({
      ok: false,
      error: {
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message: 'Invalid job',
        details: [{ field: 'translations.vi.title', message: 'Title already used' }],
      },
    });
    fireEvent.change(screen.getByLabelText('Title (VI)'), {
      target: { value: 'Thuc tap hop le' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }));

    expect(await screen.findByText('Title already used')).toBeInTheDocument();
    expect(toastError).toHaveBeenCalledWith('Invalid job');
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('publish stays disabled until the checklist (vi title, future deadline, ≥1 skill) passes', async () => {
    jobActions.publish.mockResolvedValue({ ok: true, data: makeJob() });
    render(<JobForm locale="en" job={makeJob()} skillsCatalog={skillsCatalog} locations={[]} />);

    const publish = screen.getByRole('button', { name: 'Publish' });
    expect(publish).toBeDisabled();
    expect(screen.getByText(/At least 1 skill selected/)).toHaveClass('text-amber-600');
    expect(screen.getByText(/Valid Vietnamese title/)).toHaveClass('text-green-700');

    fireEvent.click(screen.getByRole('button', { name: 'React' }));
    expect(publish).toBeDisabled();
    await chooseDeadline(futureLocal());

    expect(publish).toBeEnabled();
    expect(screen.getByText(/Expiration date in the future/)).toHaveClass('text-green-700');

    fireEvent.click(publish);
    await waitFor(() => expect(jobActions.publish).toHaveBeenCalledWith('en', 'job-1'));
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it('salary shows thousands separators and blocks saving when min > max', () => {
    render(<JobForm locale="vi" skillsCatalog={skillsCatalog} locations={[]} />);
    fireEvent.click(screen.getByLabelText('Có lương'));
    const min = screen.getByLabelText('Lương tối thiểu');
    const max = screen.getByLabelText('Lương tối đa');
    fireEvent.change(min, { target: { value: '8000000' } });
    fireEvent.change(max, { target: { value: '5.000.000' } });
    expect(min).toHaveValue('8.000.000');
    expect(max).toHaveValue('5.000.000');
    expect(
      screen.getByText('Lương tối thiểu không được lớn hơn lương tối đa.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu nháp' })).toBeDisabled();
    fireEvent.change(max, { target: { value: '12000000' } });
    expect(screen.queryByText('Lương tối thiểu không được lớn hơn lương tối đa.')).toBeNull();
    expect(screen.getByRole('button', { name: 'Lưu nháp' })).toBeEnabled();
  });

  it('edit mode: hidden notice, close action error toast, update + refresh, preview and paid salary', async () => {
    jobActions.close.mockResolvedValue({
      ok: false,
      error: { statusCode: 409, code: 'X', message: 'Cannot close', details: null },
    });
    jobActions.update.mockResolvedValue({ ok: true, data: makeJob() });
    render(
      <JobForm
        locale="en"
        job={makeJob({
          status: JobStatus.PUBLISHED,
          isHidden: true,
          hiddenReason: 'Spam content',
          translations: {
            vi: makeJob().translations.vi,
            en: {
              title: 'React Intern',
              slug: 'react-intern',
              description: null,
              requirements: null,
              benefits: null,
            },
          },
        })}
        skillsCatalog={skillsCatalog}
        locations={[]}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Spam content');
    expect(screen.getByLabelText('Title (EN)')).toHaveValue('React Intern');

    fireEvent.click(screen.getByRole('button', { name: 'Close Job' }));
    // Đóng tin phải xác nhận qua hộp thoại có tên tin.
    const closeDialog = screen.getByRole('dialog');
    expect(closeDialog).toHaveTextContent('Close this job?');
    fireEvent.click(within(closeDialog).getByRole('button', { name: 'Close Job' }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Cannot close'));

    expect(screen.queryByLabelText('Minimum Salary')).toBeNull();
    fireEvent.click(screen.getByLabelText('Paid Internship'));
    fireEvent.change(screen.getByLabelText('Minimum Salary'), { target: { value: '3000000' } });
    fireEvent.change(screen.getByLabelText('Maximum Salary'), { target: { value: '5000000' } });

    // Tin đã đăng: nút lưu là "Save changes", không phải "Save Draft".
    expect(screen.queryByRole('button', { name: 'Save Draft' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(jobActions.update).toHaveBeenCalledTimes(1));
    expect(jobActions.update.mock.calls[0][1]).toBe('job-1');
    expect(jobActions.update.mock.calls[0][2]).toMatchObject({
      isPaid: true,
      salaryMin: 3000000,
      salaryMax: 5000000,
      translations: { en: { title: 'React Intern' } },
    });
    await waitFor(() => expect(refreshMock).not.toHaveBeenCalled());

    const previewToggle = screen.getByRole('button', { name: 'Preview' });
    expect(previewToggle).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(previewToggle);
    expect(screen.getByRole('button', { name: 'Back to editing' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await screen.findByRole('heading', { name: 'Thuc tap React' })).toBeInTheDocument();
    expect(await screen.findByText('React')).toContainHTML('React');
    expect(screen.queryByRole('button', { name: 'Save Draft' })).not.toBeInTheDocument();
  });
});

describe('JobForm salary regression', () => {
  it('ticking then unticking "paid" with empty salary still saves (no hidden NaN error)', async () => {
    jobActions.create.mockResolvedValue({ ok: true, data: { id: 'job-x' } });
    render(<JobForm locale="en" skillsCatalog={skillsCatalog} locations={[]} />);

    fireEvent.change(screen.getByLabelText('Title (VI)'), { target: { value: 'Thuc tap luong' } });
    const skill = screen.getByRole('button', { name: 'React' });
    expect(skill).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(skill);
    expect(skill).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByLabelText('Paid Internship'));
    fireEvent.change(screen.getByLabelText('Minimum Salary'), { target: { value: '' } });
    fireEvent.click(screen.getByLabelText('Paid Internship'));
    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }));

    await waitFor(() => expect(jobActions.create).toHaveBeenCalledTimes(1));
    expect(jobActions.create.mock.calls[0][1]).toMatchObject({
      isPaid: false,
      salaryMin: null,
      salaryMax: null,
    });
  });
});

describe('JobsListClient', () => {
  const rows: RecruiterJobListItem[] = [
    {
      id: 'd1',
      shortId: 'aaa111',
      status: JobStatus.DRAFT,
      isHidden: false,
      title: 'Draft job',
      hasEnglish: true,
      expiresAt: null,
      publishedAt: null,
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'p1',
      shortId: 'bbb222',
      status: JobStatus.PUBLISHED,
      isHidden: true,
      title: 'Published job',
      hasEnglish: false,
      expiresAt: '2027-01-01T00:00:00Z',
      publishedAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'c1',
      shortId: 'ccc333',
      status: JobStatus.CLOSED,
      isHidden: false,
      title: 'Closed job',
      hasEnglish: false,
      expiresAt: null,
      publishedAt: null,
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];
  const data = { data: rows, meta: { page: 1, limit: 20, total: 3, totalPages: 2 } };

  it('shows only actions allowed for each status and filters by tab', () => {
    searchParams = new URLSearchParams('page=3&q=react');
    render(<JobsListClient locale="en" data={data} activeStatus={JobStatus.DRAFT} />);

    const draftRow = screen.getByText('Draft job').closest('tr')!;
    expect(within(draftRow).getByRole('button', { name: 'Delete Draft' })).toBeInTheDocument();
    expect(within(draftRow).queryByRole('button', { name: 'Close Job' })).toBeNull();
    expect(within(draftRow).getByText('EN')).toBeInTheDocument();

    const publishedRow = screen.getByText('Published job').closest('tr')!;
    expect(within(publishedRow).getByRole('button', { name: 'Close Job' })).toBeInTheDocument();
    expect(within(publishedRow).getByText('Hidden')).toBeInTheDocument();

    const closedRow = screen.getByText('Closed job').closest('tr')!;
    expect(within(closedRow).getByRole('button', { name: 'Reopen Job' })).toBeInTheDocument();

    expect(screen.getByRole('tab', { name: 'Draft' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('tab', { name: 'Draft' }));
    expect(pushMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('tab', { name: 'Published' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/recruiter/jobs?q=react&status=PUBLISHED', {
      scroll: false,
    });
    fireEvent.click(screen.getByRole('tab', { name: 'All' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/recruiter/jobs?q=react', { scroll: false });

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/recruiter/jobs?page=2&q=react', {
      scroll: false,
    });
  });

  it('delete requires confirmation; failed delete keeps the dialog open', async () => {
    jobActions.remove.mockResolvedValueOnce({
      ok: false,
      error: { statusCode: 404, code: 'NOT_FOUND', message: 'Job not found', details: null },
    });
    jobActions.remove.mockResolvedValueOnce({ ok: true });
    render(<JobsListClient locale="en" data={data} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete Draft' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Draft' });
    expect(jobActions.remove).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Job not found'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(jobActions.remove).toHaveBeenLastCalledWith('en', 'd1');
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it('close asks for confirmation; reopen prefills a future deadline that can be changed', async () => {
    jobActions.reopen.mockResolvedValue({ ok: true, data: {} });
    jobActions.close.mockResolvedValue({ ok: true, data: {} });
    render(<JobsListClient locale="en" data={data} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close Job' }));
    expect(jobActions.close).not.toHaveBeenCalled();
    const closeDialog = screen.getByRole('dialog');
    fireEvent.click(within(closeDialog).getByRole('button', { name: 'Close Job' }));
    await waitFor(() => expect(jobActions.close).toHaveBeenCalledWith('en', 'p1'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Reopen Job' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Suggested a new deadline 30 days from now');

    // Hạn cũ đã qua nên gợi ý 30 ngày tới, 23:59 giờ máy.
    const expected = new Date();
    expected.setDate(expected.getDate() + 30);
    expected.setHours(23, 59, 0, 0);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reopen Job' }));
    await waitFor(() =>
      expect(jobActions.reopen).toHaveBeenCalledWith('en', 'c1', {
        expiresAt: expected.toISOString(),
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('JobApplicationsClient + RecruiterDashboardClient', () => {
  it('company-wide view: job column, job filter and keyword search', () => {
    render(
      <JobApplicationsClient
        locale="en"
        companyWide={{
          jobs: [
            { value: 'j1', label: 'FE Intern' },
            { value: 'j2', label: 'QA Intern' },
          ],
          keyword: 'ali',
        }}
        data={{
          data: [
            {
              id: 'a1',
              status: ApplicationStatus.SUBMITTED,
              submittedAt: '2026-12-01T00:00:00Z',
              updatedAt: '2026-12-01T00:00:00Z',
              candidate: {
                name: 'Alice',
                email: 'alice@example.com',
                avatarUrl: null,
                headline: null,
              },
              cv: { id: 'cv1', originalName: 'alice.pdf' },
              job: { id: 'j1', title: 'FE Intern' },
            },
          ],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'All applications' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /job/i })).toBeInTheDocument();

    const search = screen.getByLabelText('Find a candidate');
    expect(search).toHaveValue('ali');
    fireEvent.change(search, { target: { value: '  bob@x.vn ' } });
    fireEvent.submit(search.closest('form')!);
    expect(pushMock).toHaveBeenLastCalledWith('/en/recruiter/jobs?keyword=bob%40x.vn', {
      scroll: false,
    });

    const jobSelect = screen.getAllByRole('combobox').find((el) => el.textContent === 'All')!;
    fireEvent.click(jobSelect);
    fireEvent.click(screen.getByRole('option', { name: 'QA Intern' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/recruiter/jobs?jobId=j2', { scroll: false });
  });

  it('lists applicants, filters by status and paginates', () => {
    render(
      <JobApplicationsClient
        locale="en"
        jobTitle="FE Intern"
        activeStatus={ApplicationStatus.SUBMITTED}
        data={{
          data: [
            {
              id: 'a1',
              status: ApplicationStatus.SUBMITTED,
              submittedAt: '2026-12-01T00:00:00Z',
              updatedAt: '2026-12-01T00:00:00Z',
              candidate: {
                name: 'Alice',
                email: 'alice@example.com',
                avatarUrl: null,
                headline: 'React dev',
              },
              cv: { id: 'cv1', originalName: 'alice.pdf' },
            },
          ],
          meta: { page: 2, limit: 20, total: 21, totalPages: 2 },
        }}
      />,
    );

    expect(screen.getByRole('link', { name: 'Alice' })).toHaveAttribute(
      'href',
      '/en/recruiter/applications/a1',
    );
    expect(screen.getByText('alice.pdf')).toBeInTheDocument();

    const select = screen.getByLabelText('Status');
    expect(select).toHaveTextContent('Submitted');
    fireEvent.click(select);
    fireEvent.click(screen.getByRole('option', { name: 'Interview' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/recruiter/jobs?status=INTERVIEW', {
      scroll: false,
    });
    fireEvent.click(select);
    fireEvent.click(screen.getByRole('option', { name: 'All' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/recruiter/jobs', { scroll: false });

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/recruiter/jobs?page=1', { scroll: false });
  });

  it('dashboard shows company CTA only when not approved and renders stats/chart', async () => {
    const stats = {
      totals: { total: 7, byStatus: { SUBMITTED: 4, INTERVIEW: 2, PASSED: 1 } },
      jobs: [
        {
          jobId: 'j1',
          title: 'FE Intern',
          status: JobStatus.PUBLISHED,
          isHidden: true,
          total: 7,
          byStatus: { SUBMITTED: 4, INTERVIEW: 2 },
        },
      ],
    } as never;

    const { rerender } = render(
      <RecruiterDashboardClient locale="en" stats={stats} company={makeCompany()} />,
    );
    expect(screen.getByRole('link', { name: 'Complete company profile' })).toHaveAttribute(
      'href',
      '/en/recruiter/company',
    );
    expect(screen.getByRole('link', { name: 'FE Intern' })).toHaveAttribute(
      'href',
      '/en/recruiter/jobs/j1/applications',
    );
    expect(
      await screen.findByRole('region', { name: 'Applications by status' }),
    ).toBeInTheDocument();

    rerender(
      <RecruiterDashboardClient
        locale="en"
        stats={{ totals: { total: 0, byStatus: {} }, jobs: [] } as never}
        company={makeCompany({ status: CompanyStatus.APPROVED })}
      />,
    );
    expect(screen.queryByRole('link', { name: 'Complete company profile' })).toBeNull();
    expect(screen.getByText('No job postings yet')).toBeInTheDocument();
  });
});

describe('CompanyForm extras', () => {
  it('restores a local draft for unapproved companies and clears it after saving', async () => {
    updateCompanyMock.mockResolvedValue({ ok: true, data: {} });
    window.localStorage.setItem(
      'recruiter_company_draft_c1',
      JSON.stringify({
        website: '',
        address: 'Draft address',
        translations: { vi: { name: 'Ten nhap', description: '' }, en: null },
      }),
    );

    render(<CompanyForm locale="en" company={makeCompany()} industries={[]} locations={[]} />);

    expect(await screen.findByText(enRecruiter.company.localDraftNotice)).toBeInTheDocument();
    expect(screen.getByLabelText('Company Name')).toHaveValue('Ten nhap');
    expect(screen.getByRole('status')).toHaveTextContent('pending admin approval');

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(updateCompanyMock).toHaveBeenCalledTimes(1));
    expect(updateCompanyMock.mock.calls[0][1]).toMatchObject({
      address: 'Draft address',
      translations: { vi: { name: 'Ten nhap' }, en: null },
    });
    await waitFor(() =>
      expect(screen.queryByText(enRecruiter.company.localDraftNotice)).not.toBeInTheDocument(),
    );
    expect(toastSuccess).toHaveBeenCalledWith('Company profile saved');
  });

  it('approved company in Vietnamese: no draft persistence, server field errors are shown', async () => {
    updateCompanyMock.mockResolvedValue({
      ok: false,
      error: {
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message: 'Invalid',
        details: [{ field: 'address', message: 'Địa chỉ không hợp lệ' }],
      },
    });
    render(
      <CompanyForm
        locale="vi"
        company={makeCompany({ status: CompanyStatus.APPROVED })}
        industries={[{ id: 'i1', name: 'IT' } as never]}
        locations={[{ id: 'l1', name: 'Ha Noi' } as never]}
      />,
    );

    expect(window.localStorage.getItem('recruiter_company_draft_c1')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));

    expect(await screen.findByText('Địa chỉ không hợp lệ')).toBeInTheDocument();
    expect(toastError).toHaveBeenCalledWith('Invalid');
  });

  it('keeps the English translation when the user cancels the drop confirmation', async () => {
    render(
      <CompanyForm
        locale="en"
        industries={[]}
        locations={[]}
        company={makeCompany({
          translations: {
            vi: { name: 'Cong ty ACME', slug: 'acme', description: null },
            en: { name: 'ACME', slug: 'acme-en', description: null },
          },
        })}
      />,
    );

    fireEvent.click(screen.getByLabelText('Include English translation'));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Confirm removing English translation',
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(updateCompanyMock).not.toHaveBeenCalled();
  });

  it('uploads a logo and shows it, or toasts the upload error', async () => {
    uploadLogoMock.mockResolvedValueOnce({
      ok: false,
      error: { statusCode: 413, code: 'X', message: 'Too big', details: null },
    });
    uploadLogoMock.mockResolvedValueOnce({ ok: true, data: { logoUrl: 'https://cdn/logo.png' } });
    render(<CompanyForm locale="en" company={makeCompany()} industries={[]} locations={[]} />);

    const input = screen.getByLabelText(/Company Logo/);
    const file = new File(['png'], 'logo.png', { type: 'image/png' });

    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Too big'));

    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByRole('img', { name: 'Cong ty ACME' })).toHaveAttribute(
      'src',
      'https://cdn/logo.png',
    );
    expect(uploadLogoMock.mock.calls[1][1]).toBeInstanceOf(FormData);
  });
});

describe('ApplicationDetailClient extras', () => {
  it('renders one button per allowed transition and none for terminal applications', () => {
    const { rerender } = render(
      <ApplicationDetailClient locale="en" application={makeApplication()} />,
    );
    expect(screen.getByRole('button', { name: 'Interview' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Not selected' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Passed' })).toBeNull();

    rerender(
      <ApplicationDetailClient
        locale="en"
        application={makeApplication({
          status: ApplicationStatus.WITHDRAWN,
          allowedTransitions: [],
        })}
      />,
    );
    expect(screen.queryByRole('heading', { name: 'Update Status' })).toBeNull();
  });

  it('confirms a transition with a candidate note, cancel resets, other errors toast', async () => {
    changeStatusMock.mockResolvedValueOnce({
      ok: false,
      error: { statusCode: 403, code: 'FORBIDDEN', message: 'Not yours', details: null },
    });
    changeStatusMock.mockResolvedValueOnce({ ok: true, data: {} });
    render(<ApplicationDetailClient locale="en" application={makeApplication()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Not selected' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(changeStatusMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Not selected' }));
    fireEvent.change(screen.getByLabelText('Message visible to candidate'), {
      target: { value: '  Thanks for applying  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Not yours'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(refreshMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(changeStatusMock).toHaveBeenLastCalledWith('en', 'app-1', {
      to: ApplicationStatus.FAILED,
      note: 'Thanks for applying',
      interview: null,
    });
    expect(toastSuccess).toHaveBeenCalled();
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it('requires an interview schedule before moving to interview', async () => {
    render(<ApplicationDetailClient locale="en" application={makeApplication()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Interview' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    expect(await within(dialog).findByText(/interview date and time/i)).toBeInTheDocument();
    expect(changeStatusMock).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('radio', { name: /online/i }));
    fireEvent.change(within(dialog).getByPlaceholderText(/https/i), {
      target: { value: 'meet.google.com/abc' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    expect(await within(dialog).findByText(/must start with http/i)).toBeInTheDocument();
    expect(changeStatusMock).not.toHaveBeenCalled();
  });

  it('shows internal notes read-only (no edit/delete) and ignores blank notes', async () => {
    createNoteMock.mockResolvedValue({
      ok: false,
      error: { statusCode: 500, code: 'X', message: 'Note failed', details: null },
    });
    render(<ApplicationDetailClient locale="en" application={makeApplication()} />);

    const note = screen.getByText('Existing internal note').closest('li')!;
    expect(within(note).getByText('Recruiter Bob')).toBeInTheDocument();
    expect(within(note).queryByRole('button')).toBeNull();
    expect(screen.queryByRole('button', { name: /edit|delete/i })).toBeNull();
    expect(screen.getByText('Orphan note').closest('li')).toHaveTextContent('—');

    const textarea = screen.getByPlaceholderText('Add an internal note for your hiring team...');
    fireEvent.change(textarea, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Note' }));
    expect(createNoteMock).not.toHaveBeenCalled();

    fireEvent.change(textarea, { target: { value: 'Call back' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Note' }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Note failed'));
    expect(textarea).toHaveValue('Call back');
  });

  it('downloads the CV through a fresh signed URL', async () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    getCvUrlMock.mockResolvedValueOnce({ ok: true, data: { url: 'https://signed/cv.pdf' } });
    getCvUrlMock.mockResolvedValueOnce({
      ok: false,
      error: { statusCode: 404, code: 'NOT_FOUND', message: 'CV gone', details: null },
    });
    render(<ApplicationDetailClient locale="vi" application={makeApplication()} />);

    expect(screen.getByText('HUST')).toBeInTheDocument();
    expect(screen.getByText('React (Lv 4/5)')).toBeInTheDocument();
    expect(screen.getByText('Portfolio')).toBeInTheDocument();

    const button = screen.getByRole('button', { name: /CV/ });
    fireEvent.click(button);
    await waitFor(() =>
      expect(openSpy).toHaveBeenCalledWith(
        'https://signed/cv.pdf',
        '_blank',
        'noopener,noreferrer',
      ),
    );
    fireEvent.click(button);
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('CV gone'));
    expect(getCvUrlMock).toHaveBeenCalledTimes(2);
    openSpy.mockRestore();
  });
});
