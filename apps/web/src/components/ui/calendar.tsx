'use client';

import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { DayPicker, type DropdownProps } from 'react-day-picker';
import { enUS } from 'date-fns/locale/en-US';
import { vi } from 'date-fns/locale/vi';

import { cn } from '@/lib/utils';

import type { PropsBase, PropsSingle } from 'react-day-picker';
import type { Locale } from '@/lib/routes';

export type CalendarProps = Omit<PropsBase, 'locale'> & PropsSingle & { locale?: Locale };

/** Custom Radix Select dropdown replacing native OS `<select>` for shadcn/ui + AntD polish. */
function CalendarDropdown({
  options = [],
  value,
  onChange,
  'aria-label': ariaLabel,
}: DropdownProps) {
  const stringValue = value !== undefined && value !== null ? String(value) : '';

  const handleValueChange = (nextValue: string) => {
    if (!onChange) return;
    const syntheticEvent = {
      target: { value: nextValue },
      currentTarget: { value: nextValue },
    } as React.ChangeEvent<HTMLSelectElement>;
    onChange(syntheticEvent);
  };

  return (
    <SelectPrimitive.Root value={stringValue} onValueChange={handleValueChange}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d6e4dc] bg-white px-2.5 text-xs font-semibold text-[#172c29] shadow-2xs outline-none transition hover:border-[#0f5d4e] hover:text-[#0f5d4e] focus-visible:border-[#0f5d4e]"
      >
        <SelectPrimitive.Value />
        <SelectPrimitive.Icon>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-[150] max-h-56 min-w-[110px] overflow-hidden rounded-xl border border-[#d6e4dc] bg-white p-1 shadow-xl"
        >
          <SelectPrimitive.Viewport className="max-h-52 overflow-y-auto p-0.5">
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={String(opt.value)}
                disabled={opt.disabled}
                className="relative flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg py-1.5 pr-7 pl-2.5 text-xs font-medium text-[#172c29] outline-none transition data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[highlighted]:bg-[#ecf3ef] data-[highlighted]:text-[#0b4a3e] data-[state=checked]:font-bold data-[state=checked]:text-[#0f5d4e]"
              >
                <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-2 inline-flex items-center">
                  <Check className="h-3.5 w-3.5 text-[#0f5d4e]" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

export function Calendar({
  locale = 'vi',
  className,
  captionLayout = 'dropdown',
  startMonth = new Date(1950, 0),
  endMonth = new Date(2040, 11),
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      locale={locale === 'vi' ? vi : enUS}
      captionLayout={captionLayout}
      startMonth={startMonth}
      endMonth={endMonth}
      hideNavigation={false}
      components={{ Dropdown: CalendarDropdown }}
      className={cn('rounded-xl p-3', className)}
      {...props}
    />
  );
}
