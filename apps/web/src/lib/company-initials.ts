// Tiền tố pháp lý/loại hình đứng trước tên riêng của doanh nghiệp Việt Nam.
const PREFIX =
  /^(công ty|cty|tập đoàn|ngân hàng|tổng công ty|trách nhiệm hữu hạn|tnhh|một thành viên|mtv|cổ phần|cp|thương mại cổ phần|tmcp|liên doanh|chi nhánh)\b\s*/i;
const SUFFIX =
  /\s*\b(việt nam|vietnam|vn|jsc|co\.?,? ?ltd\.?|ltd\.?|llc|inc\.?|corp\.?|corporation|group)$/i;

/** Hai chữ cái đại diện cho logo dự phòng, lấy từ tên riêng (bỏ "Công ty TNHH", "Ngân hàng TMCP"...). */
export function companyInitials(name: string): string {
  let core = name.normalize('NFC').replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 6 && PREFIX.test(core); i++) core = core.replace(PREFIX, '');
  for (let i = 0; i < 3 && SUFFIX.test(core); i++) core = core.replace(SUFFIX, '');
  const words = (core || name).split(' ').filter((w) => /\p{L}|\p{N}/u.test(w));
  if (!words.length) return '?';
  const first = words[0] ?? '';
  const initials =
    words.length === 1
      ? Array.from(first.replace(/[^\p{L}\p{N}]/gu, ''))
          .slice(0, 2)
          .join('')
      : words
          .slice(0, 2)
          .map((w) => Array.from(w.replace(/[^\p{L}\p{N}]/gu, ''))[0] ?? '')
          .join('');
  return initials.toLocaleUpperCase('vi') || '?';
}
