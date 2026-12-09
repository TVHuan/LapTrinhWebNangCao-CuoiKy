import viAuth from '@/messages/vi/auth.json';
import viPublic from '@/messages/vi/public.json';
import viCandidate from '@/messages/vi/candidate.json';
import viAccount from '@/messages/vi/account.json';
import viCommon from '@/messages/vi/common.json';
import enAuth from '@/messages/en/auth.json';
import enPublic from '@/messages/en/public.json';
import enCandidate from '@/messages/en/candidate.json';
import enAccount from '@/messages/en/account.json';
import enCommon from '@/messages/en/common.json';
import type { Locale } from '@/lib/routes';
export const namespaces = [
  'common',
  'auth',
  'public',
  'candidate',
  'account',
  'recruiter',
  'admin',
  'notifications',
  'ui',
] as const;
export const copy = {
  vi: { ...viCommon, ...viAuth, ...viPublic, ...viCandidate, ...viAccount },
  en: { ...enCommon, ...enAuth, ...enPublic, ...enCandidate, ...enAccount },
} satisfies Record<Locale, Record<string, string>>;
export const dictionary = (locale: Locale) => copy[locale];
export const statusLabel = (status: string, locale: Locale) =>
  (
    ({
      vi: {
        SUBMITTED: 'Đã nộp',
        REVIEWING: 'Đang xem xét',
        INTERVIEW: 'Phỏng vấn',
        PASSED: 'Trúng tuyển',
        FAILED: 'Chưa phù hợp',
        WITHDRAWN: 'Đã rút',
      },
      en: {
        SUBMITTED: 'Submitted',
        REVIEWING: 'In review',
        INTERVIEW: 'Interview',
        PASSED: 'Passed',
        FAILED: 'Not selected',
        WITHDRAWN: 'Withdrawn',
      },
    })[locale] as Record<string, string>
  )[status] ?? status;
