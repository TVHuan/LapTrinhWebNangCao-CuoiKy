import { CalendarClock, MapPin, Video } from 'lucide-react';

import type { InterviewSchedule, Locale } from '@ltwnc/shared';

/** Giờ phỏng vấn theo giờ Việt Nam, vd "09:00 · Thứ Hai, 14/12/2026". */
export function formatInterviewTime(iso: string, locale: Locale): string {
  const date = new Date(iso);
  const tz = 'Asia/Ho_Chi_Minh';
  const lang = locale === 'vi' ? 'vi-VN' : 'en-GB';
  const time = new Intl.DateTimeFormat(lang, {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  const day = new Intl.DateTimeFormat(lang, {
    timeZone: tz,
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
  return `${time} · ${day.charAt(0).toUpperCase()}${day.slice(1)}`;
}

/** Thẻ lịch phỏng vấn trong timeline đơn (ứng viên và nhà tuyển dụng). */
export function InterviewSummary({
  interview,
  locale,
}: {
  interview: InterviewSchedule;
  locale: Locale;
}) {
  const vi = locale === 'vi';
  const online = interview.mode === 'ONLINE';
  return (
    <div className="interview-card mt-2 rounded-lg border px-3 py-2.5 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <CalendarClock aria-hidden size={16} />
        {formatInterviewTime(interview.at, locale)}
      </p>
      <p className="mt-1 flex items-start gap-2 text-[0.8125rem]">
        {online ? (
          <Video aria-hidden size={16} className="mt-0.5 shrink-0" />
        ) : (
          <MapPin aria-hidden size={16} className="mt-0.5 shrink-0" />
        )}
        <span className="min-w-0 break-words">
          <span className="font-medium">
            {online ? (vi ? 'Trực tuyến: ' : 'Online: ') : vi ? 'Tại: ' : 'At: '}
          </span>
          {online ? (
            <a
              href={interview.location}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {interview.location}
            </a>
          ) : (
            interview.location
          )}
        </span>
      </p>
    </div>
  );
}
