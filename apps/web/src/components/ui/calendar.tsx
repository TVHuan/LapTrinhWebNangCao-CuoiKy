'use client';

import { DayPicker } from 'react-day-picker';
import { enUS, vi } from 'date-fns/locale';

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
