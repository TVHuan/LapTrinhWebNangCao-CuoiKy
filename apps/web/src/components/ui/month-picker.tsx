'use client';

import { useState } from 'react';

import { Select } from './select';

import type { Locale } from '@/lib/routes';

export interface MonthPickerProps {
  value?: string | null;
  onChange: (value: string) => void;
  label?: string;
  locale?: Locale;
  error?: string;
  disabled?: boolean;
}

/** Month/year picker for education and project periods. */
export function MonthPicker({ value, ...props }: MonthPickerProps) {
  return <MonthPickerFields key={value ?? ''} value={value} {...props} />;
}

function MonthPickerFields({
  value,
  onChange,
  label,
  locale = 'vi',
  error,
  disabled,
}: MonthPickerProps) {
  const [savedYear = '', savedMonth = ''] = value?.split('-') ?? [];
  const [year, setYear] = useState(savedYear);
  const [month, setMonth] = useState(savedMonth);
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 86 }, (_, index) => String(currentYear + 15 - index));
  if (savedYear && !years.includes(savedYear)) years.push(savedYear);
  years.sort((a, b) => Number(b) - Number(a));
  const months = Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1).padStart(2, '0'),
    label: new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
      month: 'long',
    }).format(new Date(2020, index, 1)),
  }));

  function update(nextYear: string, nextMonth: string) {
    setYear(nextYear);
    setMonth(nextMonth);
    onChange(nextYear && nextMonth ? `${nextYear}-${nextMonth}` : '');
  }

  return (
    <fieldset disabled={disabled} className="m-0 w-full space-y-2 border-0 p-0">
      {label && <legend className="mb-2 text-sm font-medium text-[#172c29]">{label}</legend>}
      <div className="grid grid-cols-2 gap-2">
        <Select
          ariaLabel={`${label ? `${label} · ` : ''}${locale === 'vi' ? 'Tháng' : 'Month'}`}
          ariaInvalid={Boolean(error)}
          placeholder={locale === 'vi' ? 'Tháng' : 'Month'}
          value={month}
          disabled={disabled}
          options={months}
          onValueChange={(nextMonth) => update(year, nextMonth)}
        />
        <Select
          ariaLabel={`${label ? `${label} · ` : ''}${locale === 'vi' ? 'Năm' : 'Year'}`}
          ariaInvalid={Boolean(error)}
          placeholder={locale === 'vi' ? 'Năm' : 'Year'}
          value={year}
          disabled={disabled}
          options={years.map((item) => ({ value: item, label: item }))}
          onValueChange={(nextYear) => update(nextYear, month)}
        />
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}
