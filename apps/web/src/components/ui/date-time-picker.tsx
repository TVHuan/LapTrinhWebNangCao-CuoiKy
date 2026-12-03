'use client';

import { useId } from 'react';

import { Input } from './input';
import { DatePicker } from './date-picker';

import type { Locale } from '@/lib/routes';

export interface DateTimePickerProps {
  value?: string | null;
  onChange: (value: string) => void;
  label: string;
  locale?: Locale;
  error?: string;
  hint?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
}

/** Composes the shared calendar with an accessible time input for local datetimes. */
export function DateTimePicker({
  value,
  onChange,
  label,
  locale = 'vi',
  error,
  hint,
  disabled,
  minDate,
  maxDate,
}: DateTimePickerProps) {
  const id = useId();
  const [date = '', time = ''] = value?.split('T') ?? [];
  const dateLabel = locale === 'vi' ? `${label} · ngày` : `${label} · date`;
  const timeLabel = locale === 'vi' ? `${label} · giờ` : `${label} · time`;

  return (
    <div className="w-full space-y-2">
      <span className="block text-sm font-medium text-[#172c29]">{label}</span>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(7.5rem,0.55fr)] gap-2">
        <DatePicker
          value={date}
          onChange={(nextDate) => onChange(nextDate ? `${nextDate}T${time || '09:00'}` : '')}
          locale={locale}
          ariaLabel={dateLabel}
          disabled={disabled}
          error={error}
          minDate={minDate}
          maxDate={maxDate}
        />
        <Input
          id={`${id}-time`}
          type="time"
          aria-label={timeLabel}
          aria-invalid={Boolean(error)}
          value={time}
          disabled={disabled || !date}
          onChange={(event) => onChange(date ? `${date}T${event.target.value}` : '')}
          className="min-w-0"
        />
      </div>
      {hint && !error && <p className="text-xs text-[#62736f]">{hint}</p>}
    </div>
  );
}
