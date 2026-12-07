import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { ApplicationStatus, NotificationType, Role } from '@ltwnc/shared';

import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { getNotificationHref } from '@/features/notifications/notification-link';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
  usePathname: () => '/vi/notifications',
  useSearchParams: () => new URLSearchParams(),
}));

const fetchNotificationsMock = vi.fn();
const fetchUnreadCountMock = vi.fn();
const markReadMock = vi.fn();
const markAllMock = vi.fn();

vi.mock('@/features/notifications/client', () => ({
  fetchNotifications: (...args: unknown[]) => fetchNotificationsMock(...args),
  fetchUnreadCount: (...args: unknown[]) => fetchUnreadCountMock(...args),
}));
vi.mock('@/features/notifications/actions', () => ({
  markNotificationReadAction: (...args: unknown[]) => markReadMock(...args),
  markAllNotificationsReadAction: (...args: unknown[]) => markAllMock(...args),
}));

class MockEventSource {
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  addEventListener = vi.fn();
  close = vi.fn();
  constructor() {
    queueMicrotask(() => {
      void fetchUnreadCountMock().then((res: { data: { count: number } }) =>
        this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(res.data) })),
      );
    });
  }
}

describe('Notifications (T08)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('EventSource', MockEventSource);
    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 2 } });
    fetchNotificationsMock.mockResolvedValue({
      ok: true,
      data: {
        data: [
          {
            id: 'n1',
            type: NotificationType.NEW_APPLICATION,
            data: {
              applicationId: 'app-1',
              jobId: 'job-1',
              jobTitle: { vi: 'Frontend Intern', en: 'Frontend Intern' },
              candidateName: 'Nguyen Van A',
            },
            title: 'New Application',
            body: 'Nguyen Van A applied',
            readAt: null,
            createdAt: '2026-12-01T10:00:00Z',
          },
        ],
        meta: { page: 1, limit: 8, total: 1, totalPages: 1 },
      },
    });
    markReadMock.mockResolvedValue({ ok: true });
    markAllMock.mockResolvedValue({ ok: true, data: { updated: 2 } });
  });

  it('maps notification types to role-safe internal routes', () => {
    expect(
      getNotificationHref(
        {
          type: NotificationType.APPLICATION_STATUS_CHANGED,
          data: {
            applicationId: 'a1',
            jobId: 'j1',
            jobTitle: { vi: 'Intern', en: null },
            fromStatus: ApplicationStatus.SUBMITTED,
            toStatus: ApplicationStatus.INTERVIEW,
            note: null,
            candidateName: null,
          },
        },
        'vi',
        Role.CANDIDATE,
      ),
    ).toBe('/vi/candidate/applications/a1');

    expect(
      getNotificationHref(
        {
          type: NotificationType.APPLICATION_STATUS_CHANGED,
          data: {
            applicationId: 'a1',
            jobId: 'j1',
            jobTitle: { vi: 'Intern', en: null },
            fromStatus: ApplicationStatus.SUBMITTED,
            toStatus: ApplicationStatus.WITHDRAWN,
            note: null,
            candidateName: 'A',
          },
        },
        'en',
        Role.RECRUITER,
      ),
    ).toBe('/en/recruiter/applications/a1');

    expect(
      getNotificationHref(
        {
          type: NotificationType.COMPANY_REJECTED,
          data: { companyId: 'c1', companyName: { vi: 'ACME', en: null }, reason: 'Missing info' },
        },
        'vi',
        Role.RECRUITER,
      ),
    ).toBe('/vi/recruiter/company');

    expect(
      getNotificationHref(
        {
          type: NotificationType.JOB_HIDDEN,
          data: { jobId: 'j9', jobTitle: { vi: 'Intern', en: null }, reason: 'Spam' },
        },
        'en',
        Role.RECRUITER,
      ),
    ).toBe('/en/recruiter/jobs/j9/edit');
  });

  it('NotificationBell loads items on open, marks read, and navigates', async () => {
    render(<NotificationBell locale="en" role={Role.RECRUITER} initialUnreadCount={2} />);

    const bellBtn = screen.getByRole('button', { name: 'Notifications' });
    fireEvent.click(bellBtn);

    await waitFor(() => {
      expect(screen.getByText('New Application')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('New Application'));

    await waitFor(() => {
      expect(markReadMock).toHaveBeenCalledWith('en', 'n1');
      expect(pushMock).toHaveBeenCalledWith('/en/recruiter/applications/app-1');
    });
  });
});
