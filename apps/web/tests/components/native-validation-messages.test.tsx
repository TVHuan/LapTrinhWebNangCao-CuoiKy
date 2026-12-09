import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  NativeValidationMessages,
  validationMessage,
} from '@/components/form/native-validation-messages';

function field(html: string) {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  return host.firstElementChild as HTMLInputElement;
}

describe('validationMessage', () => {
  it('explains required fields by type', () => {
    expect(validationMessage(field('<input required />'), 'vi')).toBe(
      'Vui lòng điền thông tin này.',
    );
    expect(validationMessage(field('<input type="checkbox" required />'), 'vi')).toBe(
      'Vui lòng đánh dấu ô này.',
    );
    expect(validationMessage(field('<input required />'), 'en')).toBe('Please fill in this field.');
  });

  it('explains wrong email and url formats', () => {
    expect(validationMessage(field('<input type="email" value="khoa" />'), 'vi')).toContain(
      'ten@gmail.com',
    );
    expect(validationMessage(field('<input type="url" value="abc" />'), 'vi')).toContain(
      'https://',
    );
  });

  it('returns nothing for a valid field', () => {
    expect(validationMessage(field('<input type="email" value="a@b.vn" />'), 'vi')).toBe('');
  });
});

describe('NativeValidationMessages', () => {
  it('replaces the browser message on invalid and keeps custom errors from forms', () => {
    render(<NativeValidationMessages locale="vi" />);
    const required = field('<input required />');
    expect(required.checkValidity()).toBe(false);
    expect(required.validationMessage).toBe('Vui lòng điền thông tin này.');

    const custom = field('<input />');
    custom.setCustomValidity('Lỗi riêng của form');
    custom.checkValidity();
    expect(custom.validationMessage).toBe('Lỗi riêng của form');

    required.value = 'Khoa';
    required.dispatchEvent(new Event('input', { bubbles: true }));
    expect(required.checkValidity()).toBe(true);
  });
});
