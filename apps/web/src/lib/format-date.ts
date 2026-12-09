/**
 * Ngày giờ hiển thị thống nhất toàn site: dd/mm/yyyy và HH:mm, luôn theo giờ Việt Nam.
 * Cố định múi giờ vì trang render trên server (Netlify chạy UTC) sẽ lệch 7 tiếng nếu dùng
 * múi giờ của máy chủ, và để server với trình duyệt ra cùng một chuỗi (không lệch hydrate).
 */
const TIME_ZONE = 'Asia/Ho_Chi_Minh';

type DateInput = string | number | Date;

function tag(locale: string): string {
  return locale === 'en' ? 'en-GB' : 'vi-VN';
}

function toDate(value: DateInput): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "09/12/2026" */
export function formatDate(value: DateInput, locale: string): string {
  const date = toDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(tag(locale), {
    timeZone: TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/** "20:45 09/12/2026" */
export function formatDateTime(value: DateInput, locale: string): string {
  const date = toDate(value);
  if (!date) return '';
  const time = new Intl.DateTimeFormat(tag(locale), {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  return `${time} ${formatDate(date, locale)}`;
}
