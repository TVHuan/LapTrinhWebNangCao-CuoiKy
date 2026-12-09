import { NotificationType } from '@ltwnc/shared';
import {
  EMAILED_NOTIFICATION_TYPES,
  notificationEmailPath,
  renderNotificationEmail,
} from './notification-email';
import { NotificationEmailService } from './notification-email.service';

const t = (key: string, args: Record<string, string> = {}) =>
  `${key}${Object.values(args).length ? `(${Object.values(args).join(',')})` : ''}`;

describe('notification email', () => {
  it('gửi email cho đơn mới, duyệt/từ chối công ty, ẩn tin; không gửi trùng email đổi trạng thái', () => {
    expect([...EMAILED_NOTIFICATION_TYPES].sort()).toEqual(
      ['COMPANY_APPROVED', 'COMPANY_REJECTED', 'JOB_HIDDEN', 'NEW_APPLICATION'].sort(),
    );
  });

  it('link đơn mới trỏ tới trang chi tiết đơn của nhà tuyển dụng', () => {
    expect(
      notificationEmailPath(
        {
          type: NotificationType.NEW_APPLICATION,
          data: {
            applicationId: 'a1',
            jobId: 'j1',
            jobTitle: { vi: 'QA', en: null },
            candidateName: 'Khoa',
          },
        },
        'vi',
      ),
    ).toBe('/vi/recruiter/applications/a1');
  });

  it('escape nội dung người dùng nhập trong HTML', () => {
    const mail = renderNotificationEmail(
      {
        to: 'hr@test',
        name: 'Hà <b>',
        title: 'Đơn mới',
        body: 'Lý do: <script>',
        url: 'http://x/a',
      },
      t,
    );
    expect(mail.subject).toBe('Đơn mới');
    expect(mail.html).toContain('Lý do: &lt;script&gt;');
    expect(mail.html).toContain('Hà &lt;b&gt;');
    expect(mail.text).toContain('Lý do: <script>');
  });
});

describe('NotificationEmailService', () => {
  function setup() {
    const users = {
      findOneBy: jest.fn().mockResolvedValue({
        id: 'u1',
        email: 'hr@test',
        name: 'Hà',
        preferredLocale: 'vi',
        status: 'ACTIVE',
      }),
    };
    const mail = { send: jest.fn() };
    const i18n = { t: jest.fn((key: string) => key) };
    const service = new NotificationEmailService(
      users as never,
      mail as never,
      i18n as never,
      { frontendUrl: 'http://localhost:3000' } as never,
    );
    return { service, mail };
  }
  const payload = {
    type: NotificationType.JOB_HIDDEN,
    data: { jobId: 'j1', jobTitle: { vi: 'QA', en: null }, reason: 'Sai mô tả' },
  } as const;

  it('trong transaction: chỉ gửi sau commit; rollback thì bỏ', async () => {
    const { service, mail } = setup();
    const committed = { isTransactionActive: true, data: {} };
    service.sendAfterCommit(committed as never, 'u1', payload);
    expect(mail.send).not.toHaveBeenCalled();
    service.flush(committed as never, true);
    await new Promise((r) => setImmediate(r));
    expect(mail.send).toHaveBeenCalledTimes(1);

    const rolledBack = { isTransactionActive: true, data: {} };
    service.sendAfterCommit(rolledBack as never, 'u1', payload);
    service.flush(rolledBack as never, false);
    await new Promise((r) => setImmediate(r));
    expect(mail.send).toHaveBeenCalledTimes(1);
  });

  it('bỏ qua loại thông báo không gửi email', async () => {
    const { service, mail } = setup();
    service.sendAfterCommit(undefined, 'u1', {
      type: NotificationType.APPLICATION_STATUS_CHANGED,
      data: {
        applicationId: 'a1',
        jobId: 'j1',
        jobTitle: { vi: 'QA', en: null },
        fromStatus: 'SUBMITTED',
        toStatus: 'REVIEWING',
        note: null,
        candidateName: null,
      },
    });
    await new Promise((r) => setImmediate(r));
    expect(mail.send).not.toHaveBeenCalled();
  });
});
