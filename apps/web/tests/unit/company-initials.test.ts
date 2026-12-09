import { describe, expect, it } from 'vitest';

import { companyInitials } from '@/lib/company-initials';

describe('companyInitials', () => {
  it.each([
    ['Công ty Cổ phần Phần mềm Lam Sơn', 'PM'],
    ['Công ty TNHH Một thành viên Ánh Dương', 'ÁD'],
    ['Ngân hàng TMCP Kỹ Thương Việt Nam', 'KT'],
    ['Shopee Việt Nam', 'SH'],
    ['Tiki Corporation', 'TI'],
    ['FPT Software', 'FS'],
    ['Công ty', 'CT'],
    ['   ', '?'],
  ])('%s → %s', (name, expected) => {
    expect(companyInitials(name)).toBe(expected);
  });
});
