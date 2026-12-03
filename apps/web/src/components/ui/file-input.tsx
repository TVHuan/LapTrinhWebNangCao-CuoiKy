import { useId } from 'react';

import { cn } from '@/lib/utils';

import type { InputHTMLAttributes } from 'react';

export interface FileInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  hint?: string;
  error?: string;
}

/** Shared native file input for forms that submit the selected file as FormData. */
export function FileInput({ label, hint, error, className, id, ...props }: FileInputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;

  return (
    <div className="w-full space-y-2">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#172c29]">
          {label}
        </label>
      )}
      <input
        {...props}
        id={fieldId}
        type="file"
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={
          [props['aria-describedby'], error ? errorId : null, hint && !error ? hintId : null]
            .filter(Boolean)
            .join(' ') || undefined
        }
        className={cn(
          'block min-h-11 w-full rounded-lg border border-[#cfdcd3] bg-white text-sm text-[#172c29] shadow-sm outline-none transition',
          'file:mr-3 file:h-10 file:border-0 file:border-r file:border-[#cfdcd3] file:bg-[#edf7f3] file:px-3 file:font-medium file:text-[#087f6b]',
          'focus-visible:outline-none focus-visible:border-[#087f6b] focus-visible:ring-0',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-red-500 focus-visible:ring-red-500/20',
          className,
        )}
      />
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
