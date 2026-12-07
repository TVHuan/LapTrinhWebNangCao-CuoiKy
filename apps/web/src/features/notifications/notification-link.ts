import { NotificationType, Role } from '@ltwnc/shared/client';

import type { Locale, NotificationPayload, UserRole } from '@ltwnc/shared';

/**
 * Maps a notification payload and current user role to an internal route in section 4.
 * Never trusts arbitrary URLs from payloads.
 */
export function getNotificationHref(
  notification: NotificationPayload,
  locale: Locale,
  role?: UserRole,
): string {
  switch (notification.type) {
    case NotificationType.NEW_APPLICATION:
      return `/${locale}/recruiter/applications/${notification.data.applicationId}`;
    case NotificationType.APPLICATION_STATUS_CHANGED:
      if (role === Role.RECRUITER) {
        return `/${locale}/recruiter/applications/${notification.data.applicationId}`;
      }
      return `/${locale}/candidate/applications/${notification.data.applicationId}`;
    case NotificationType.COMPANY_APPROVED:
    case NotificationType.COMPANY_REJECTED:
      return `/${locale}/recruiter/company`;
    case NotificationType.JOB_HIDDEN:
      return `/${locale}/recruiter/jobs/${notification.data.jobId}/edit`;
    default:
      return `/${locale}/notifications`;
  }
}
