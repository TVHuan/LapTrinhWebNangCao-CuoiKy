'use client';

import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronDown, Search } from 'lucide-react';
import { Command } from 'cmdk';
import { forwardRef, useId, useState } from 'react';

import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import { useFilterForm } from './filter-form';

const CLEAR_VALUE = '__ltwnc_select_clear__';

export interface SelectOption<V extends string = string> {
  value: V;
  label: string;
  /** Nhãn gọn hiện trên ô khi đã chọn (ví dụ "T9" thay cho "Tháng 9"). */
  shortLabel?: string;
  disabled?: boolean;
}

export interface SelectProps<V extends string = string> {
  options: ReadonlyArray<SelectOption<V>>;
  label?: string;
  error?: string;
  hint?: string;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  containerClassName?: string;
  onValueChange?: (value: string) => void;
  onChange?: (event: { target: { name?: string; value: string } }) => void;
  onBlur?: () => void;
}

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();
}

/** Searchable accessible combobox, styled to match the shared form system. */
export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    options,
    label,
    error,
    hint,
    ariaLabel,
    ariaInvalid,
    placeholder,
    searchPlaceholder: searchPlaceholderProp,
    emptyLabel: emptyLabelProp,
    className,
    containerClassName,
    id,
    name,
    value,
    defaultValue,
    disabled,
    required,
    onValueChange,
    onChange,
    onBlur,
  },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const vi = useLocale().locale === 'vi';
  const searchPlaceholder = searchPlaceholderProp ?? (vi ? 'Tìm nhanh...' : 'Search...');
  const emptyLabel = emptyLabelProp ?? (vi ? 'Không có lựa chọn phù hợp' : 'No matching options');
  const listId = `${fieldId}-listbox`;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? '');
  const [previousDefault, setPreviousDefault] = useState(defaultValue);
  if (previousDefault !== defaultValue) {
    setPreviousDefault(defaultValue);
    setUncontrolledValue(defaultValue ?? '');
  }
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const filterForm = useFilterForm();
  const selectedValue = value === undefined ? uncontrolledValue : value;
  const selectedOption = options.find((option) => option.value === selectedValue);

  function selectValue(nextValue: string) {
    const normalizedValue = nextValue === CLEAR_VALUE ? '' : nextValue;
    if (value === undefined) setUncontrolledValue(normalizedValue);
    onValueChange?.(normalizedValue);
    onChange?.({ target: { name, value: normalizedValue } });
    setSearch('');
    setOpen(false);
    if (name && normalizedValue !== selectedValue) filterForm?.apply();
  }

  return (
    <div className={cn('w-full space-y-2', containerClassName)}>
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#172c29]">
          {label}
        </label>
      )}
      {name && <input type="hidden" name={name} value={selectedValue} disabled={disabled} />}
      <Popover.Root
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) setSearch('');
        }}
      >
        <Popover.Trigger asChild>
          <button
            id={fieldId}
            ref={ref}
            type="button"
            role="combobox"
            aria-label={ariaLabel}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-required={required || undefined}
            aria-invalid={Boolean(error || ariaInvalid)}
            aria-describedby={error ? errorId : hint ? hintId : undefined}
            disabled={disabled}
            onBlur={onBlur}
            className={cn(
              'flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-[#cfdcd3] bg-white px-3 text-left text-sm text-[#172c29] shadow-sm outline-none transition hover:border-[#9aafa4] focus-visible:border-[#0f5d4e] disabled:cursor-not-allowed disabled:opacity-50',
              'focus-visible:outline-none focus-visible:ring-0',
              !selectedOption && 'text-[#62736f]',
              error && 'border-red-500 focus-visible:border-red-500',
              className,
            )}
          >
            <span className="truncate">
              {selectedOption?.shortLabel ?? selectedOption?.label ?? placeholder ?? ''}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
          </button>
        </Popover.Trigger>
        {open && (
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={5}
              className="z-[100] w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-lg border border-[#d7e2dc] bg-white text-[#172c29] shadow-xl outline-none"
              onOpenAutoFocus={(event) => event.preventDefault()}
            >
              <Command
                label={ariaLabel ?? label ?? placeholder ?? 'Options'}
                loop
                filter={(itemValue, searchValue, keywords) => {
                  const haystack = normalizeSearch([itemValue, ...(keywords ?? [])].join(' '));
                  return haystack.includes(normalizeSearch(searchValue)) ? 1 : 0;
                }}
                className="overflow-hidden bg-white"
              >
                <div className="flex items-center gap-2 border-b border-[#e1e9e5] px-3">
                  <Search className="h-4 w-4 shrink-0 text-[#62736f]" aria-hidden="true" />
                  <Command.Input
                    autoFocus
                    value={search}
                    onValueChange={setSearch}
                    placeholder={searchPlaceholder}
                    className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#87958f] focus-visible:outline-none"
                  />
                </div>
                <Command.List id={listId} className="max-h-64 overflow-y-auto p-1">
                  <Command.Empty className="px-3 py-2 text-sm text-[#62736f]">
                    {emptyLabel}
                  </Command.Empty>
                  {placeholder && (
                    <Command.Item
                      value={CLEAR_VALUE}
                      keywords={[placeholder]}
                      onSelect={selectValue}
                      className="flex min-h-9 cursor-pointer items-center rounded-md px-3 py-1.5 text-sm text-[#62736f] aria-selected:bg-[#ecf3ef] aria-selected:text-[#0b4a3e]"
                    >
                      {placeholder}
                    </Command.Item>
                  )}
                  {options.map((option) => (
                    <Command.Item
                      key={option.value}
                      value={option.value}
                      keywords={[option.label]}
                      disabled={option.disabled}
                      onSelect={selectValue}
                      className="flex min-h-9 cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-1.5 text-sm aria-selected:bg-[#ecf3ef] aria-selected:text-[#0b4a3e] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-40"
                    >
                      <span className="min-w-0 truncate">{option.label}</span>
                      {selectedValue === option.value && (
                        <Check className="h-4 w-4 shrink-0 text-[#0f5d4e]" aria-hidden="true" />
                      )}
                    </Command.Item>
                  ))}
                </Command.List>
              </Command>
            </Popover.Content>
          </Popover.Portal>
        )}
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
});
