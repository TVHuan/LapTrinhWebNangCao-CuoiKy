import { formatDate } from '@/lib/format-date';
/** "vừa xong", "5 phút trước", "2 giờ trước", "3 ngày trước"; quá 7 ngày thì dd/mm/yyyy. */
export function formatRelativeTime(iso: string, locale: 'vi' | 'en', now = Date.now()): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';
  const seconds = Math.round((time - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 45) return locale === 'vi' ? 'vừa xong' : 'just now';
  const rtf = new Intl.RelativeTimeFormat(locale === 'vi' ? 'vi' : 'en', { numeric: 'auto' });
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return rtf.format(Math.round(seconds / 3600), 'hour');
  if (abs < 7 * 86_400) return rtf.format(Math.round(seconds / 86_400), 'day');
  return formatDate(iso, locale);
}
