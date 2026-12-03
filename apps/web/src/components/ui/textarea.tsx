import { useId } from 'react';

import { cn } from '@/lib/utils';

import type { TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, className, id, rows = 4, ...props }: TextareaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ');

  const textarea = (
    <textarea
      id={fieldId}
      rows={rows}
      className={cn(
        'min-h-24 w-full rounded-lg border border-[#cfdcd3] bg-white px-3 py-2 text-sm text-[#172c29] shadow-sm outline-none transition',
        'placeholder:text-[#62736f] focus-visible:outline-none focus:border-[#087f6b] focus:ring-0',
        'disabled:cursor-not-allowed disabled:opacity-50',
        error && 'border-red-500 focus:border-red-500 focus:ring-0',
        className,
      )}
      {...props}
      aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={
        [props['aria-describedby'], describedBy].filter(Boolean).join(' ') || undefined
      }
    />
  );

  if (!label && !hint && !error) return textarea;
  return (
    <div className="w-full space-y-2">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#172c29]">
          {label}
        </label>
      )}
      {textarea}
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
