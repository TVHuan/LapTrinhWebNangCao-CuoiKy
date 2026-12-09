/** Dung lượng file dễ đọc: "512 B", "18 KB", "1,2 MB" (không còn "0 KB" với file nhỏ). */
export function formatFileSize(bytes: number, locale: 'vi' | 'en' = 'vi'): string {
  const nf = (n: number, digits: number) =>
    n.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: digits });
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${nf(bytes / 1024, bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${nf(bytes / (1024 * 1024), 1)} MB`;
}
