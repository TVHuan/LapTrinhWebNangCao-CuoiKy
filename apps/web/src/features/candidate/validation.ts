import { CV_MAX_BYTES } from '@ltwnc/shared/client';
export function validateCv(
  file: { name: string; type: string; size: number },
  locale: 'vi' | 'en',
) {
  if (
    file.size === 0 ||
    file.size > CV_MAX_BYTES ||
    file.type !== 'application/pdf' ||
    !file.name.toLowerCase().endsWith('.pdf')
  )
    return locale === 'vi'
      ? 'Chọn tệp PDF có dung lượng tối đa 5 MB.'
      : 'Choose a PDF file up to 5 MB.';
  return null;
}
