'use client';

import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useId, useState } from 'react';

import { cn } from '@/lib/utils';

import type { SelectOption } from './select';

export interface MultiSelectProps {
  options: ReadonlyArray<SelectOption>;
  values: ReadonlyArray<string>;
  onValuesChange?: (values: string[]) => void;
  name?: string;
  label?: string;
  hint?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  clearLabel?: string;
  selectedCountLabel?: (count: number) => string;
  error?: string;
  className?: string;
  disabled?: boolean;
}

/** Search/filter multi-select with native hidden fields for regular form submission. */
export function MultiSelect({
  options,
  values,
  onValuesChange,
  name,
  label,
  hint,
  placeholder = 'Select options',
  searchPlaceholder = 'Search options...',
  emptyLabel = 'No options',
  clearLabel = 'Clear',
  selectedCountLabel = (count) => `${count} selected`,
  error,
  className,
  disabled,
}: MultiSelectProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [internalValues, setInternalValues] = useState([...values]);
  const valuesKey = JSON.stringify(values);
  const [previousValuesKey, setPreviousValuesKey] = useState(valuesKey);
  if (previousValuesKey !== valuesKey) {
    setPreviousValuesKey(valuesKey);
    setInternalValues([...values]);
  }
  const selectedValues = onValuesChange ? values : internalValues;
  const selected = options.filter((option) => selectedValues.includes(option.value));
  const filteredOptions = options.filter((option) =>
    normalizeSearch(option.label).includes(normalizeSearch(search)),
  );
  const summary =
    selected.length > 0
      ? selected.length <= 2
        ? selected.map((option) => option.label).join(', ')
        : selectedCountLabel(selected.length)
      : placeholder;

  function toggle(value: string) {
    const nextValues = selectedValues.includes(value)
      ? selectedValues.filter((item) => item !== value)
      : [...selectedValues, value];
    if (onValuesChange) onValuesChange(nextValues);
    else setInternalValues(nextValues);
  }

  function clear() {
    if (onValuesChange) onValuesChange([]);
    else setInternalValues([]);
  }

  return (
    <div className={cn('w-full space-y-2', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-[#172c29]">
          {label}
        </label>
      )}
      {name &&
        selectedValues.map((value) => (
          <input key={value} type="hidden" name={name} value={value} />
        ))}
      <Popover.Root
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) setSearch('');
        }}
      >
        <Popover.Trigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-describedby={error ? errorId : undefined}
            className={cn(
              'flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-[#cfdcd3] bg-white px-3 text-left text-sm text-[#172c29] shadow-sm outline-none transition hover:border-[#9aafa4] focus-visible:border-[#087f6b] focus-visible:ring-2 focus-visible:ring-[#087f6b]/20 disabled:cursor-not-allowed disabled:opacity-50',
              error && 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20',
            )}
          >
            <span className={cn('truncate', selected.length === 0 && 'text-[#62736f]')}>
              {summary}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={5}
            className="z-[100] w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-lg border border-[#d7e2dc] bg-white shadow-xl outline-none"
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            {selected.length > 0 && (
              <div className="flex items-center justify-between border-b border-[#e1e9e5] px-3 py-2 text-xs text-[#62736f]">
                <span>{selectedCountLabel(selected.length)}</span>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 font-medium text-[#087f6b] hover:text-[#066956]"
                  onClick={clear}
                >
                  <X className="h-3.5 w-3.5" /> {clearLabel}
                </button>
              </div>
            )}
            <div className="flex items-center gap-2 border-b border-[#e1e9e5] px-3">
              <Search className="h-4 w-4 shrink-0 text-[#62736f]" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={searchPlaceholder}
                aria-label={label ? `${label} · ${searchPlaceholder}` : searchPlaceholder}
                className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#87958f]"
              />
            </div>
            <div className="max-h-64 overflow-y-auto p-1" role="group" aria-label={label}>
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-2 text-sm text-[#62736f]">{emptyLabel}</p>
              ) : (
                filteredOptions.map((option) => {
                  const checked = selectedValues.includes(option.value);
                  return (
                    <label
                      key={option.value}
                      className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-sm hover:bg-[#edf7f3]"
                    >
                      <span
                        className={cn(
                          'grid h-4 w-4 shrink-0 place-items-center rounded border border-[#b8c9c0]',
                          checked && 'border-[#087f6b] bg-[#087f6b] text-white',
                        )}
                        aria-hidden="true"
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={checked}
                        disabled={option.disabled}
                        onChange={() => toggle(option.value)}
                      />
                      <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    </label>
                  );
                })
              )}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {hint && <p className="text-xs text-[#62736f]">{hint}</p>}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();
}
