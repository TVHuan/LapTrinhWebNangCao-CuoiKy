import { useId } from 'react';

import { cn } from '@/lib/utils';

import type { SelectHTMLAttributes } from 'react';

export interface SelectOption<V extends string = string> {
  value: V;
  label: string;
  disabled?: boolean;
}

export interface SelectProps<V extends string = string> extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'children'
> {
  options: ReadonlyArray<SelectOption<V>>;
  label?: string;
  error?: string;
  placeholder?: string;
}

export function Select<V extends string = string>({
  options,
  label,
  error,
  placeholder,
  className,
  id,
  ...props
}: SelectProps<V>) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;

  return (
    <div className="w-full space-y-2">
      {label && (
        <label htmlFor={fieldId} className="text-sm font-medium">
          {label}
        </label>
      )}
      <select
        id={fieldId}
        className={cn(
          'h-11 w-full rounded-lg border border-[#cfdcd3] bg-white px-3 text-sm text-[#172c29] outline-none transition',
          'focus:border-[#087f6b] focus:ring-2 focus:ring-[#087f6b]/15',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-red-500',
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...props}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
