'use client';

import { forwardRef, useId } from 'react';

import { cn } from '@/lib/utils';

import type { InputHTMLAttributes } from 'react';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  hint?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, hint, error, className, id, ...props },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const descriptionId = `${fieldId}-description`;

  return (
    <div className="space-y-1">
      <label htmlFor={fieldId} className="flex w-fit cursor-pointer items-center gap-2 text-sm">
        <input
          {...props}
          ref={ref}
          id={fieldId}
          type="checkbox"
          aria-invalid={Boolean(error)}
          aria-describedby={hint || error ? descriptionId : undefined}
          className={cn(
            'h-4 w-4 shrink-0 rounded border-[#cfdcd3] accent-[#087f6b] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#087f6b]/30',
            'disabled:cursor-not-allowed disabled:opacity-50',
            className,
          )}
        />
        <span className="font-medium text-[#172c29]">{label}</span>
      </label>
      {hint && !error && (
        <p id={descriptionId} className="pl-6 text-xs text-[#62736f]">
          {hint}
        </p>
      )}
      {error && (
        <p id={descriptionId} role="alert" className="pl-6 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
});
