import { beforeEach, describe, expect, it, vi } from 'vitest';

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { NotificationType, Role } from '@ltwnc/shared';

import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { NotificationsPageClient } from '@/features/notifications/components/notifications-page-client';
import viNotifications from '@/messages/vi/notifications.json';

import type { NotificationItem } from '@ltwnc/shared';

const pushMock = vi.fn();
const refreshMock = vi.fn();
let searchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
  usePathname: () => '/en/notifications',
  useSearchParams: () => searchParams,
}));

const fetchNotificationsMock = vi.fn();
const fetchUnreadCountMock = vi.fn();
const markReadMock = vi.fn();
const markAllMock = vi.fn();

vi.mock('@/features/notifications/client', () => ({
  fetchNotifications: (...args: unknown[]) => fetchNotificationsMock(...args),
  fetchUnreadCount: (...args: unknown[]) => fetchUnreadCountMock(...args),
}));
const toastMock = vi.fn();
vi.mock('sonner', () => ({ toast: (...args: unknown[]) => toastMock(...args) }));
vi.mock('@/features/notifications/actions', () => ({
  markNotificationReadAction: (...args: unknown[]) => markReadMock(...args),
  markAllNotificationsReadAction: (...args: unknown[]) => markAllMock(...args),
}));

class StubEventSource {
  static last: StubEventSource | null = null;
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  addEventListener = vi.fn();
  close = vi.fn();
  constructor() {
    StubEventSource.last = this;
    queueMicrotask(() => {
      void fetchUnreadCountMock().then((res: { data: { count: number } }) =>
        this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(res.data) })),
      );
    });
  }
}

function item(overrides: Partial<NotificationItem> = {}): NotificationItem {
  return {
    id: 'n1',
    type: NotificationType.JOB_HIDDEN,
    data: { jobId: 'j1', jobTitle: { vi: 'Intern', en: null }, reason: 'Spam' },
    title: 'Job hidden',
    body: 'Your job was hidden',
    readAt: null,
    createdAt: '2026-12-01T10:00:00Z',
    ...overrides,
  } as NotificationItem;
}

const page = (data: NotificationItem[], totalPages = 1) => ({
  data,
  meta: { page: 1, limit: 20, total: data.length, totalPages },
});

beforeEach(() => {
  vi.clearAllMocks();
  searchParams = new URLSearchParams();
  vi.stubGlobal('EventSource', StubEventSource);
  fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 2 } });
  markReadMock.mockImplementation(async () => {
    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 1 } });
    return { ok: true };
  });
  markAllMock.mockImplementation(async () => {
    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 0 } });
    return { ok: true, data: { updated: 2 } };
  });
  fetchNotificationsMock.mockResolvedValue({ ok: true, data: page([]) });
});

describe('NotificationBell', () => {
  it('shows an accessible unread badge capped at 99+', async () => {
    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 150 } });
    render(<NotificationBell locale="en" initialUnreadCount={3} />);

    expect(screen.getByLabelText('3 unread notifications')).toHaveTextContent('3');
    expect(await screen.findByLabelText('150 unread notifications')).toHaveTextContent('99+');
  });

  it('mark all read clears the badge and the unread markers', async () => {
    fetchNotificationsMock.mockResolvedValue({ ok: true, data: page([item()]) });
    render(<NotificationBell locale="en" role={Role.RECRUITER} initialUnreadCount={2} />);
    await screen.findByLabelText('2 unread notifications');

    const bell = screen.getByRole('button', { name: 'Notifications' });
    fireEvent.click(bell);
    expect(bell).toHaveAttribute('aria-expanded', 'true');
    const popover = await screen.findByRole('dialog', { name: 'Notifications' });
    await within(popover).findByText('Job hidden');
    expect(fetchNotificationsMock).toHaveBeenCalledWith('en', { page: 1, limit: 8 });

    fetchNotificationsMock.mockResolvedValue({
      ok: true,
      data: page([item({ readAt: '2026-12-01T11:00:00Z' })]),
    });
    fireEvent.click(within(popover).getByRole('button', { name: 'Mark all as read' }));
    await waitFor(() =>
      expect(screen.queryByLabelText(/unread notifications/)).not.toBeInTheDocument(),
    );
    expect(within(popover).queryByRole('button', { name: 'Mark all as read' })).toBeNull();
    expect(within(popover).getByText('Job hidden').closest('button')).toHaveClass('opacity-75');
  });

  it('read items navigate without re-marking; Escape and outside click close the popover', async () => {
    fetchNotificationsMock.mockResolvedValue({
      ok: true,
      data: page([item({ readAt: '2026-12-01T11:00:00Z' })]),
    });
    render(<NotificationBell locale="en" role={Role.RECRUITER} />);

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    await screen.findByText('Job hidden');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    await screen.findByText('Job hidden');
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    fireEvent.click(await screen.findByText('Job hidden'));
    expect(markReadMock).not.toHaveBeenCalled();
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith('/en/recruiter/jobs/j1/edit'));
  });

  it('shows an error with retry, then the empty state', async () => {
    fetchNotificationsMock.mockResolvedValueOnce({ ok: false, error: { statusCode: 500 } });
    fetchNotificationsMock.mockResolvedValueOnce({ ok: true, data: page([]) });
    render(<NotificationBell locale="vi" />);

    fireEvent.click(screen.getByRole('button', { name: 'Thông báo' }));
    const retry = await screen.findByRole('button', { name: 'Thử lại' });
    fireEvent.click(retry);

    expect(await screen.findByText(viNotifications.emptyTitle)).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/vi/notifications');
  });

  it('reloads the open list when the stream announces a new notification', async () => {
    fetchNotificationsMock.mockResolvedValue({ ok: true, data: page([item()]) });
    render(<NotificationBell locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    await screen.findByText('Job hidden');
    expect(fetchNotificationsMock).toHaveBeenCalledTimes(1);

    act(() => {
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ unreadCount: 4 }) }),
      );
    });
    await waitFor(() => expect(fetchNotificationsMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByLabelText('4 unread notifications')).toBeInTheDocument();
  });

  it('toasts only when the count grows after the first sync, not on page load', async () => {
    render(<NotificationBell locale="en" initialUnreadCount={0} />);
    expect(await screen.findByLabelText('2 unread notifications')).toBeInTheDocument();
    expect(toastMock).not.toHaveBeenCalled();

    act(() => {
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ unreadCount: 3 }) }),
      );
    });
    await screen.findByLabelText('3 unread notifications');
    expect(toastMock).toHaveBeenCalledTimes(1);
    expect(toastMock.mock.calls[0]?.[0]).toBe('You have a new notification');

    act(() => {
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ unreadCount: 1 }) }),
      );
    });
    await screen.findByLabelText('1 unread notifications');
    expect(toastMock).toHaveBeenCalledTimes(1);
  });

  it('shows a relative time for each item', async () => {
    fetchNotificationsMock.mockResolvedValue({
      ok: true,
      data: page([item({ createdAt: new Date(Date.now() - 5 * 60_000).toISOString() })]),
    });
    render(<NotificationBell locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByText('5 minutes ago')).toBeInTheDocument();
  });
});

describe('NotificationsPageClient', () => {
  it('opens a notification: marks it read, updates the count and routes by role', async () => {
    render(
      <NotificationsPageClient
        locale="en"
        role={Role.CANDIDATE}
        unreadOnly={false}
        initialData={page([
          item({
            id: 'n2',
            type: NotificationType.APPLICATION_STATUS_CHANGED,
            data: { applicationId: 'a9' } as never,
            title: 'Status changed',
          }),
        ])}
      />,
    );
    expect(await screen.findByText('2 unread notifications')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Status changed'));
    await waitFor(() => expect(markReadMock).toHaveBeenCalledWith('en', 'n2'));
    expect(pushMock).toHaveBeenCalledWith('/en/candidate/applications/a9');
    expect(await screen.findByText('1 unread notifications')).toBeInTheDocument();
  });

  it('filters all/unread, paginates and marks everything read', async () => {
    searchParams = new URLSearchParams('page=2');
    const { rerender } = render(
      <NotificationsPageClient
        locale="en"
        role={Role.RECRUITER}
        unreadOnly
        initialData={page([item()], 3)}
      />,
    );
    await screen.findByText('2 unread notifications');

    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/notifications', { scroll: false });
    // The server response commits the first filter before selecting another.
    rerender(
      <NotificationsPageClient
        locale="en"
        role={Role.RECRUITER}
        unreadOnly={false}
        initialData={page([item()], 3)}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Unread' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/notifications?unread=true', { scroll: false });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(pushMock).toHaveBeenLastCalledWith('/en/notifications?page=2', { scroll: false });

    const markAll = screen.getByRole('button', { name: 'Mark all as read' });
    fireEvent.click(markAll);
    await waitFor(() => expect(markAll).toBeDisabled());
    expect(refreshMock).not.toHaveBeenCalled();
    expect(fetchNotificationsMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/unread notifications/)).toBeNull();
  });

  it('reflects the stream connection state and shows the empty state', async () => {
    render(
      <NotificationsPageClient
        locale="en"
        role={Role.RECRUITER}
        unreadOnly={false}
        initialData={page([])}
      />,
    );

    expect(screen.getByText('No notifications yet')).toBeInTheDocument();
    act(() => StubEventSource.last?.onopen?.());
    expect(screen.getByText('Live')).toBeInTheDocument();
    act(() => StubEventSource.last?.onerror?.());
    expect(screen.getByText('Reconnecting...')).toBeInTheDocument();
  });
  it('replaces items when a server navigation sends a new page', async () => {
    const view = render(
      <NotificationsPageClient
        locale="en"
        role={Role.CANDIDATE}
        unreadOnly={false}
        initialData={page([item({ title: 'Old page' })], 2)}
      />,
    );
    await screen.findByText('Old page');
    view.rerender(
      <NotificationsPageClient
        locale="en"
        role={Role.CANDIDATE}
        unreadOnly={false}
        initialData={{
          data: [item({ id: 'new', title: 'New page' })],
          meta: { page: 2, limit: 20, total: 40, totalPages: 2 },
        }}
      />,
    );
    expect(screen.queryByText('Old page')).toBeNull();
    expect(screen.getByText('New page')).toBeInTheDocument();
  });

  it('queues newer stream events behind an in-flight list request without overlap', async () => {
    render(
      <NotificationsPageClient
        locale="en"
        role={Role.CANDIDATE}
        unreadOnly={false}
        initialData={page([item()])}
      />,
    );
    await screen.findByText('2 unread notifications');
    let complete!: (value: unknown) => void;
    fetchNotificationsMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        }),
    );
    fetchNotificationsMock.mockResolvedValue({
      ok: true,
      data: page([item({ title: 'Newest notification' })]),
    });
    act(() =>
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ count: 3 }) }),
      ),
    );
    expect(fetchNotificationsMock).toHaveBeenCalledTimes(1);
    act(() => {
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ count: 4 }) }),
      );
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ count: 5 }) }),
      );
    });
    expect(fetchNotificationsMock).toHaveBeenCalledTimes(1);
    await act(async () => complete({ ok: true, data: page([item({ title: 'Older response' })]) }));
    expect(fetchNotificationsMock).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('Newest notification')).toBeInTheDocument();
  });

  it('falls back to reloading after mark-all when count reconciliation fails', async () => {
    render(
      <NotificationsPageClient
        locale="en"
        role={Role.CANDIDATE}
        unreadOnly
        initialData={page([item()])}
      />,
    );
    await screen.findByText('2 unread notifications');
    markAllMock.mockResolvedValueOnce({ ok: true, data: { updated: 2 } });
    fetchUnreadCountMock.mockResolvedValue({ ok: false });
    fetchNotificationsMock.mockResolvedValue({ ok: true, data: page([]) });
    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    expect(await screen.findByText('No notifications yet')).toBeInTheDocument();
    expect(fetchNotificationsMock).toHaveBeenCalledTimes(1);
    expect(fetchNotificationsMock).toHaveBeenCalledWith('en', { page: 1, limit: 20, unread: true });
  });

  it('coalesces SSE echoes received before the mark-all response into one post-commit read', async () => {
    render(
      <NotificationsPageClient
        locale="en"
        role={Role.CANDIDATE}
        unreadOnly
        initialData={page([item()])}
      />,
    );
    await screen.findByText('2 unread notifications');
    let complete!: (value: unknown) => void;
    markAllMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    act(() => {
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ count: 1 }) }),
      );
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ count: 0 }) }),
      );
    });
    expect(fetchNotificationsMock).not.toHaveBeenCalled();
    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 0 } });
    await act(async () => complete({ ok: true, data: { updated: 2 } }));
    expect(fetchNotificationsMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText('No notifications yet')).toBeInTheDocument();
  });

  it('does not discard stream changes while a mark-all action fails', async () => {
    render(
      <NotificationsPageClient
        locale="en"
        role={Role.CANDIDATE}
        unreadOnly={false}
        initialData={page([item()])}
      />,
    );
    await screen.findByText('2 unread notifications');
    let complete!: (value: unknown) => void;
    markAllMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    act(() =>
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ count: 3 }) }),
      ),
    );
    expect(fetchNotificationsMock).not.toHaveBeenCalled();
    fetchNotificationsMock.mockResolvedValue({
      ok: true,
      data: page([item({ title: 'Unrelated new notification' })]),
    });
    await act(async () => complete({ ok: false }));
    expect(fetchNotificationsMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Unrelated new notification')).toBeInTheDocument();
  });

  it('does not reuse or apply a pending list from a previous account', async () => {
    const view = render(
      <NotificationsPageClient
        locale="en"
        userId="account-a"
        role={Role.CANDIDATE}
        unreadOnly={false}
        initialData={page([item()])}
      />,
    );
    await screen.findByText('2 unread notifications');
    let complete!: (value: unknown) => void;
    fetchNotificationsMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        }),
    );
    act(() =>
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ count: 3 }) }),
      ),
    );
    view.rerender(
      <NotificationsPageClient
        locale="en"
        userId="account-b"
        role={Role.CANDIDATE}
        unreadOnly={false}
        initialData={page([item({ title: 'Account B' })])}
      />,
    );
    await screen.findByText('2 unread notifications');
    fetchNotificationsMock.mockResolvedValue({
      ok: true,
      data: page([item({ title: 'Account B updated' })]),
    });
    act(() =>
      StubEventSource.last?.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ count: 4 }) }),
      ),
    );
    expect(await screen.findByText('Account B updated')).toBeInTheDocument();
    await act(async () =>
      complete({ ok: true, data: page([item({ title: 'Private account A' })]) }),
    );
    expect(screen.queryByText('Private account A')).toBeNull();
    expect(screen.getByText('Account B updated')).toBeInTheDocument();
  });
});

it('keeps the notification list and bell visible while a background refresh is pending', async () => {
  fetchNotificationsMock.mockResolvedValueOnce({ ok: true, data: page([item()]) });
  render(<NotificationBell locale="en" />);
  const bell = screen.getByRole('button', { name: 'Notifications' });
  fireEvent.click(bell);
  await screen.findByText('Job hidden');
  fireEvent.click(bell);
  let complete!: (value: unknown) => void;
  fetchNotificationsMock.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        complete = resolve;
      }),
  );
  fireEvent.click(bell);
  const dialog = screen.getByRole('dialog', { name: 'Notifications' });
  expect(within(dialog).getByText('Job hidden')).toBeInTheDocument();
  expect(dialog.querySelector('.animate-pulse')).toBeNull();
  expect(within(bell).queryByRole('status')).toBeNull();
  await act(async () => complete({ ok: true, data: page([item({ title: 'Updated item' })]) }));
  expect(within(dialog).getByText('Updated item')).toBeInTheDocument();
});
