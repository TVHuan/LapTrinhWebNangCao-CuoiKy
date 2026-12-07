'use client';

import { DayPicker } from 'react-day-picker';
import { enUS } from 'date-fns/locale/en-US';
import { vi } from 'date-fns/locale/vi';

import { cn } from '@/lib/utils';

import type { PropsBase, PropsSingle } from 'react-day-picker';
import type { Locale } from '@/lib/routes';

export type CalendarProps = Omit<PropsBase, 'locale'> & PropsSingle & { locale?: Locale };

export function Calendar({ locale = 'vi', className, ...props }: CalendarProps) {
  return (
    <DayPicker
      locale={locale === 'vi' ? vi : enUS}
      className={cn('rounded-lg p-3', className)}
      {...props}
    />
  );
}
