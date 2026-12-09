import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fireEvent, render, screen, within } from '@testing-library/react';

import { Role } from '@ltwnc/shared';

import { MarkdownPreview } from '@/components/backoffice/markdown-preview';
import { StatusBarChart } from '@/components/backoffice/status-bar-chart';
import {
  BackofficeShell,
  buildBreadcrumbs,
} from '@/components/layouts/backoffice/backoffice-shell';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/modal';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import viAdmin from '@/messages/vi/admin.json';
import viUi from '@/messages/vi/ui.json';

let pathname = '/en/recruiter/jobs/j1/edit';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(),
}));

const logoutMock = vi.fn();
vi.mock('@/features/auth/actions', () => ({
  logoutAction: (...a: unknown[]) => logoutMock(...a),
}));

vi.mock('@/features/notifications/components/notification-bell', () => ({
  NotificationBell: ({ role }: { role?: string }) => <span data-testid="bell">{role}</span>,
}));

beforeEach(() => {
  vi.clearAllMocks();
  pathname = '/en/recruiter/jobs/j1/edit';
});

describe('Modal / ConfirmDialog accessibility', () => {
  it('moves focus into the dialog, restores it on close and closes on overlay click', () => {
    render(
      <Modal.Root>
        <Modal.Trigger>
          <button type="button">Open</button>
        </Modal.Trigger>
        <Modal.Content>
          <Modal.Title>Settings</Modal.Title>
          <input aria-label="First field" />
          <Modal.Close />
        </Modal.Content>
      </Modal.Root>,
    );

    const opener = screen.getByRole('button', { name: 'Open' });
    opener.focus();
    fireEvent.click(opener);

    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    expect(screen.getByLabelText('First field')).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Đóng' })).toBeInTheDocument();

    // Clicking inside the dialog keeps it open; clicking the backdrop closes it.
    fireEvent.mouseDown(dialog);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.mouseDown(dialog.parentElement!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('focuses the dialog itself when it has no focusable children', () => {
    render(
      <Modal.Root open onOpenChange={vi.fn()}>
        <Modal.Content>
          <Modal.Title>Read only</Modal.Title>
          <p>Nothing to click</p>
        </Modal.Content>
      </Modal.Root>,
    );
    expect(screen.getByRole('dialog', { name: 'Read only' })).toHaveFocus();
  });

  it('throws a helpful error when parts are used outside Modal.Root', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Modal.Title>Orphan</Modal.Title>)).toThrow(
      'Modal components must be used inside Modal.Root',
    );
    spy.mockRestore();
  });

  it('ConfirmDialog: named by its title, Escape cancels, loading disables both buttons', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const { rerender } = render(
      <ConfirmDialog
        open
        title="Delete draft"
        description="Cannot be undone"
        confirmLabel="Delete"
        cancelLabel="Keep"
        destructive
        onConfirm={onConfirm}
        onCancel={onCancel}
      >
        <Textarea label="Reason" error="Too short" />
      </ConfirmDialog>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Delete draft' });
    expect(within(dialog).getByText('Cannot be undone')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Reason')).toHaveAttribute('aria-invalid', 'true');
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Too short');
    expect(within(dialog).getByLabelText('Reason')).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);

    rerender(
      <ConfirmDialog
        open
        loading
        title="Delete draft"
        confirmLabel="Delete"
        cancelLabel="Keep"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole('button', { name: 'Keep' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Delete/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Delete/ })).toHaveAttribute('aria-busy', 'true');

    rerender(
      <ConfirmDialog
        open={false}
        title="Delete draft"
        confirmLabel="Delete"
        cancelLabel="Keep"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('Pagination / DataTable / Select', () => {
  it('Pagination hides for a single page, disables Next on the last page, works by keyboard', () => {
    const onPageChange = vi.fn();
    const { container, rerender } = render(
      <Pagination page={1} limit={10} totalPages={1} onPageChange={onPageChange} />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<Pagination page={3} limit={10} totalPages={3} onPageChange={onPageChange} />);
    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(within(nav).getByRole('button', { name: 'Next' })).toBeDisabled();
    const previous = within(nav).getByRole('button', { name: 'Previous' });
    expect(previous).toBeEnabled();
    expect(previous).toHaveAttribute('type', 'button');
    expect(screen.getByText('Page 3 / 3')).toHaveAttribute('aria-live', 'polite');

    previous.focus();
    expect(previous).toHaveFocus();
    fireEvent.click(previous);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('DataTable renders loading skeletons, rows with caption and its pagination', () => {
    const columns = [
      { key: 'name', header: 'Name', render: (r: { id: string; name: string }) => r.name },
    ];
    const { rerender, container } = render(
      <DataTable columns={columns} rows={[]} getRowKey={(r) => r.id} loading emptyTitle="Empty" />,
    );
    expect(screen.queryByText('Empty')).toBeNull();
    expect(container.querySelectorAll('.animate-pulse, [class*="h-10"]').length).toBeGreaterThan(0);

    rerender(
      <DataTable
        columns={columns}
        rows={[]}
        getRowKey={(r) => r.id}
        emptyTitle="Nothing here"
        emptyDescription="Try another filter"
      />,
    );
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByText('Try another filter')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();

    rerender(
      <DataTable
        columns={columns}
        rows={[
          { id: '1', name: 'Alpha' },
          { id: '2', name: 'Beta' },
        ]}
        getRowKey={(r) => r.id}
        emptyTitle="Empty"
        caption="People"
        pagination={{ page: 1, limit: 2, totalPages: 2, onPageChange: vi.fn() }}
      />,
    );
    const table = screen.getByRole('table', { name: 'People' });
    expect(within(table).getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
  });

  it('Select links label and error, renders placeholder and disabled options', () => {
    render(
      <Select
        label="Size"
        placeholder="Choose"
        error="Required"
        options={[
          { value: 'a', label: 'Small' },
          { value: 'b', label: 'Big', disabled: true },
        ]}
      />,
    );
    const select = screen.getByLabelText('Size');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription('Required');
    expect(select).toHaveTextContent('Choose');
    fireEvent.click(select);
    expect(screen.getByRole('option', { name: 'Choose' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Big' })).toHaveAttribute('data-disabled', 'true');
  });
});

describe('MarkdownPreview / StatusBarChart', () => {
  it('renders safe markdown subset and never injects raw HTML or non-http links', () => {
    const { container } = render(
      <MarkdownPreview
        content={[
          '# Title',
          '## Sub',
          '### Small',
          'Use **bold** and `code` with [docs](https://example.com)',
          '- one',
          '* two',
          '',
          '<img src=x onerror=alert(1)> [bad](javascript:alert(1))',
        ].join('\n')}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Title' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Sub' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Small' })).toBeInTheDocument();
    expect(screen.getByText('bold').tagName).toBe('STRONG');
    expect(screen.getByText('code').tagName).toBe('CODE');
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute(
      'rel',
      'noopener noreferrer nofollow',
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('MarkdownPreview shows the empty text only when provided', () => {
    const { container, rerender } = render(<MarkdownPreview content="   " />);
    expect(container).toBeEmptyDOMElement();
    rerender(<MarkdownPreview content={null} emptyText="—" />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('StatusBarChart scales bars against the max value and handles no data', () => {
    const { rerender } = render(
      <StatusBarChart
        title="Jobs"
        subtitle="All time"
        items={[
          { key: 'a', label: 'Open', value: 10 },
          { key: 'b', label: 'Closed', value: 5, colorClass: 'bg-red-600' },
        ]}
      />,
    );
    const region = screen.getByRole('region', { name: 'Jobs' });
    expect(within(region).getByText('All time')).toBeInTheDocument();
    const bars = region.querySelectorAll<HTMLElement>('li div[style]');
    expect(bars[0].style.width).toBe('100%');
    expect(bars[1].style.width).toBe('50%');
    expect(bars[1]).toHaveClass('bg-red-600');

    rerender(<StatusBarChart title="Jobs" items={[]} emptyText="Nothing yet" />);
    expect(screen.getByText('Nothing yet')).toBeInTheDocument();
  });
});

describe('buildBreadcrumbs', () => {
  const nav = [
    { href: '/en/recruiter', label: 'Dashboard', exact: true },
    { href: '/en/recruiter/company', label: 'Company' },
    { href: '/en/recruiter/jobs', label: 'Jobs' },
    { href: '/en/recruiter/applications', label: 'Applications' },
  ];
  const labels = {
    newJob: 'New job',
    editJob: 'Edit job',
    jobApplications: 'Applicants',
    applicationDetail: 'Application',
  };

  it.each([
    ['/en/recruiter', ['Dashboard']],
    ['/en/recruiter/applications', ['Dashboard', 'Applications']],
    ['/en/recruiter/company', ['Dashboard', 'Company']],
    ['/en/recruiter/jobs/new', ['Dashboard', 'Jobs', 'New job']],
    ['/en/recruiter/jobs/abc/edit', ['Dashboard', 'Jobs', 'Edit job']],
    ['/en/recruiter/jobs/abc/applications', ['Dashboard', 'Jobs', 'Applicants']],
    ['/en/recruiter/applications/app-1', ['Dashboard', 'Applications', 'Application']],
    ['/en/recruiter/unknown', ['Dashboard']],
  ])('%s → %j', (path, expected) => {
    expect(buildBreadcrumbs(path, nav, labels).map((c) => c.label)).toEqual(expected);
  });

  it('links every crumb except the sub page and handles empty / non-exact nav', () => {
    expect(buildBreadcrumbs('/en/recruiter/jobs/new', nav, labels)).toEqual([
      { label: 'Dashboard', href: '/en/recruiter' },
      { label: 'Jobs', href: '/en/recruiter/jobs' },
      { label: 'New job' },
    ]);
    expect(buildBreadcrumbs('/en/admin', [], labels)).toEqual([]);
    expect(
      buildBreadcrumbs('/en/admin/users', [{ href: '/en/admin/users', label: 'Users' }], labels),
    ).toEqual([{ label: 'Users', href: '/en/admin/users' }]);
  });
});

describe('BackofficeShell', () => {
  const recruiter = { id: 'r1', name: 'Rita', email: 'r@x.com', role: Role.RECRUITER };

  it('renders role navigation with the active item, breadcrumbs and locale switch', () => {
    render(
      <BackofficeShell locale="en" user={recruiter}>
        <p>Page body</p>
      </BackofficeShell>,
    );

    const nav = screen.getByRole('navigation', { name: 'Backoffice navigation' });
    expect(within(nav).getByRole('link', { name: 'Job Postings' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
      'aria-current',
    );
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(crumbs).getByText('Edit Job Posting')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'VI' })).toHaveAttribute(
      'href',
      '/vi/recruiter/jobs/j1/edit',
    );
    expect(screen.getByTestId('bell')).toHaveTextContent(Role.RECRUITER);
    expect(screen.getByText('Page body')).toBeInTheDocument();
  });

  it('admin shell: admin nav, mobile drawer opens/closes (Escape) and logout calls the action', () => {
    pathname = '/vi/admin';
    render(
      <BackofficeShell
        locale="vi"
        user={{ id: 'a1', name: 'Ann', email: 'a@x.com', role: Role.ADMIN }}
      >
        <p>Admin body</p>
      </BackofficeShell>,
    );

    expect(screen.queryByRole('navigation', { name: viUi.breadcrumb })).toBeNull();
    const nav = screen.getByRole('navigation', { name: viUi.backofficeNav });
    expect(within(nav).getByRole('link', { name: viAdmin.nav.dashboard })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: viAdmin.nav.users })).toHaveAttribute(
      'href',
      '/vi/admin/users',
    );

    const openMenu = screen.getByRole('button', { name: viUi.openMenu });
    fireEvent.click(openMenu);
    expect(screen.getByRole('dialog', { name: viUi.mobileNav })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(openMenu);
    fireEvent.click(screen.getByRole('button', { name: viUi.closeMenu }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: viAdmin.nav.logout }));
    expect(logoutMock).toHaveBeenCalledWith('vi');
  });
});

it('retains existing table rows and pagination during a refresh without loading skeletons', () => {
  const { container, rerender } = render(
    <DataTable
      columns={[
        { key: 'name', header: 'Name', render: (row: { id: string; name: string }) => row.name },
      ]}
      rows={[{ id: '1', name: 'Existing result' }]}
      getRowKey={(row) => row.id}
      refreshing
      emptyTitle="Empty"
      pagination={{ page: 1, limit: 20, totalPages: 2, onPageChange: vi.fn() }}
    />,
  );
  expect(screen.getByText('Existing result')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  expect(container.querySelector('[aria-busy=true]')).not.toBeNull();
  expect(screen.queryByRole('status', { name: 'Loading data' })).toBeNull();
  expect(container.querySelector('.animate-pulse')).toBeNull();
  rerender(
    <DataTable
      columns={[]}
      rows={[]}
      getRowKey={() => ''}
      refreshing
      emptyTitle="No matches yet"
    />,
  );
  expect(screen.getByText('No matches yet')).toBeInTheDocument();
  expect(container.querySelector('.animate-pulse')).toBeNull();
});
