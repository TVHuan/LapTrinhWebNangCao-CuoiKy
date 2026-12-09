'use client';

import { useState, useMemo } from 'react';

import { Select } from './select';

import type { Locale } from '@/lib/routes';

// One formatter per locale, shared by every education/project date picker.
const MONTH_OPTIONS = Object.fromEntries(
  (['vi', 'en'] as const).map((locale) => {
    const long = new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
      month: 'long',
      timeZone: 'UTC',
    });
    const short = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
    return [
      locale,
      Array.from({ length: 12 }, (_, index) => {
        const date = new Date(Date.UTC(2020, index, 1));
        const label = long.format(date);
        return {
          value: String(index + 1).padStart(2, '0'),
          label: locale === 'vi' ? label.charAt(0).toUpperCase() + label.slice(1) : label,
          // Ô hẹp chỉ hiện "T9" / "Sep"; danh sách vẫn đầy đủ "Tháng 9" / "September".
          shortLabel: locale === 'vi' ? `T${index + 1}` : short.format(date),
        };
      }),
    ];
  }),
) as Record<Locale, { value: string; label: string; shortLabel: string }[]>;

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
  const years = useMemo(() => {
    // Học vấn/dự án của thực tập sinh: 30 năm trước đến 6 năm tới là đủ, không phải cuộn dài.
    const options = Array.from({ length: 37 }, (_, index) => String(currentYear + 6 - index));
    if (savedYear && !options.includes(savedYear)) options.push(savedYear);
    return options
      .sort((a, b) => Number(b) - Number(a))
      .map((item) => ({ value: item, label: item }));
  }, [currentYear, savedYear]);
  const months = MONTH_OPTIONS[locale];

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
          options={years}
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
