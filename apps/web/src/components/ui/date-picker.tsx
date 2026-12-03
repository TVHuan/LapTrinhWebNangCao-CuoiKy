'use client';

import * as Popover from '@radix-ui/react-popover';
import { format } from 'date-fns';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';

import { cn } from '@/lib/utils';

import { Calendar } from './calendar';

import type { Locale } from '@/lib/routes';
import type { Matcher } from 'react-day-picker';

export interface DatePickerProps {
  value?: string | null;
  onChange: (value: string) => void;
  locale?: Locale;
  label?: string;
  ariaLabel?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  className?: string;
}

/** Calendar date picker that stores a timezone-safe YYYY-MM-DD value. */
export function DatePicker({
  value,
  onChange,
  locale = 'vi',
  label,
  ariaLabel,
  hint,
  error,
  disabled,
  minDate,
  maxDate,
  className,
}: DatePickerProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const [open, setOpen] = useState(false);
  const selected = parseDateOnly(value);
  const formatLocale = locale === 'vi' ? 'vi-VN' : 'en-US';
  const disabledDays: Matcher[] = [];
  if (minDate) disabledDays.push({ before: minDate });
  if (maxDate) disabledDays.push({ after: maxDate });

  return (
    <div className={cn('w-full space-y-2', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-[#172c29]">
          {label}
        </label>
      )}
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-label={ariaLabel ?? label}
            data-invalid={Boolean(error)}
            aria-describedby={error ? errorId : hint ? hintId : undefined}
            aria-haspopup="dialog"
            aria-expanded={open}
            data-empty={!selected}
            className={cn(
              'flex h-11 w-full items-center justify-between gap-3 rounded-lg border border-[#cfdcd3] bg-white px-3 text-left text-sm text-[#172c29] shadow-sm outline-none transition',
              'hover:border-[#9aafa4] focus-visible:outline-none focus-visible:border-[#087f6b] focus-visible:ring-0',
              'disabled:cursor-not-allowed disabled:opacity-50 data-[empty=true]:text-[#62736f]',
              error && 'border-red-500 focus-visible:border-red-500 focus-visible:ring-0',
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0 text-[#087f6b]" aria-hidden="true" />
              <span className="truncate">
                {selected
                  ? new Intl.DateTimeFormat(formatLocale, { dateStyle: 'long' }).format(selected)
                  : locale === 'vi'
                    ? 'Chọn ngày'
                    : 'Choose a date'}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={5}
            className="calendar-popover z-[110] rounded-xl border border-[#d7e2dc] bg-white shadow-xl outline-none"
          >
            <Calendar
              mode="single"
              autoFocus
              locale={locale}
              selected={selected}
              disabled={disabledDays.length ? disabledDays : undefined}
              defaultMonth={selected}
              onSelect={(date) => {
                onChange(date ? format(date, 'yyyy-MM-dd') : '');
                setOpen(false);
              }}
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {hint && !error && (
        <p id={hintId} className="text-xs text-[#62736f]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function parseDateOnly(value?: string | null): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day)
    return undefined;
  return date;
}
