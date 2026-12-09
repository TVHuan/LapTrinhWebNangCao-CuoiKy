'use client';

import { useEffect } from 'react';

import type { Locale } from '@/lib/routes';

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** Câu báo lỗi theo trạng thái validity của trường, thay câu mặc định (thường là tiếng Anh) của trình duyệt. */
export function validationMessage(el: Field, locale: Locale): string {
  const vi = locale === 'vi';
  const v = el.validity;
  const input = el instanceof HTMLInputElement ? el : null;
  if (v.valueMissing) {
    if (input?.type === 'checkbox')
      return vi ? 'Vui lòng đánh dấu ô này.' : 'Please tick this box.';
    if (input?.type === 'file') return vi ? 'Vui lòng chọn tệp.' : 'Please choose a file.';
    if (el instanceof HTMLSelectElement || input?.type === 'radio')
      return vi ? 'Vui lòng chọn một mục.' : 'Please choose an option.';
    return vi ? 'Vui lòng điền thông tin này.' : 'Please fill in this field.';
  }
  if (v.typeMismatch) {
    if (input?.type === 'email')
      return vi
        ? 'Email chưa đúng định dạng, ví dụ ten@gmail.com.'
        : 'Enter a valid email, e.g. name@gmail.com.';
    if (input?.type === 'url')
      return vi
        ? 'Đường dẫn cần bắt đầu bằng http:// hoặc https://.'
        : 'The link must start with http:// or https://.';
    return vi ? 'Giá trị chưa đúng định dạng.' : 'The value is not in the right format.';
  }
  if (v.tooShort && !(el instanceof HTMLSelectElement))
    return vi
      ? `Nhập ít nhất ${el.minLength} ký tự (hiện có ${el.value.length}).`
      : `Enter at least ${el.minLength} characters (currently ${el.value.length}).`;
  if (v.tooLong && !(el instanceof HTMLSelectElement))
    return vi ? `Tối đa ${el.maxLength} ký tự.` : `Use at most ${el.maxLength} characters.`;
  if (v.badInput) return vi ? 'Vui lòng nhập một số hợp lệ.' : 'Please enter a valid number.';
  if (v.rangeUnderflow && input)
    return vi ? `Giá trị nhỏ nhất là ${input.min}.` : `The minimum is ${input.min}.`;
  if (v.rangeOverflow && input)
    return vi ? `Giá trị lớn nhất là ${input.max}.` : `The maximum is ${input.max}.`;
  if (v.stepMismatch) return vi ? 'Giá trị chưa hợp lệ.' : 'This value is not allowed.';
  if (v.patternMismatch)
    return (
      el.title || (vi ? 'Giá trị chưa đúng định dạng.' : 'The value is not in the right format.')
    );
  return '';
}

const isField = (target: EventTarget | null): target is Field =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLSelectElement;

/**
 * Dịch thông báo validate gốc của trình duyệt sang ngôn ngữ của trang cho mọi form.
 * Chỉ ghi đè lỗi đến từ ràng buộc HTML (required, type, minLength...), không đụng
 * lỗi tuỳ biến mà form tự đặt bằng setCustomValidity.
 */
export function NativeValidationMessages({ locale }: { locale: Locale }) {
  useEffect(() => {
    const ours = new WeakSet<Field>();

    const onInvalid = (event: Event) => {
      const el = event.target;
      if (!isField(el)) return;
      if (el.validity.customError && !ours.has(el)) return;
      el.setCustomValidity('');
      const message = validationMessage(el, locale);
      if (message) {
        el.setCustomValidity(message);
        ours.add(el);
      }
    };
    // Người dùng sửa thì xoá câu đã đặt để trình duyệt kiểm lại từ đầu.
    const onEdit = (event: Event) => {
      const el = event.target;
      if (isField(el) && ours.has(el)) {
        el.setCustomValidity('');
        ours.delete(el);
      }
    };
    document.addEventListener('invalid', onInvalid, true);
    document.addEventListener('input', onEdit, true);
    document.addEventListener('change', onEdit, true);
    return () => {
      document.removeEventListener('invalid', onInvalid, true);
      document.removeEventListener('input', onEdit, true);
      document.removeEventListener('change', onEdit, true);
    };
  }, [locale]);
  return null;
}
