import type { Locale } from '@/lib/routes';
export function validateAvatar(
  file: { type: string; size: number },
  locale: Locale,
): string | null {
  return !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size === 0 ||
    file.size > 2 * 1024 * 1024
    ? locale === 'vi'
      ? 'Ảnh JPG, PNG hoặc WebP, tối đa 2 MB.'
      : 'Choose a JPG, PNG or WebP image up to 2 MB.'
    : null;
}
