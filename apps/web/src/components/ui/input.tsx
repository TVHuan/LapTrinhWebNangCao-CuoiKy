import { useId } from 'react';

import { cn } from '@/lib/utils';

import type { InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, className, id, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ');

  const input = (
    <input
      id={inputId}
      className={cn(
        'h-11 w-full rounded-lg border border-[#cfdcd3] bg-white px-3 text-sm text-[#172c29] shadow-sm outline-none transition',
        'placeholder:text-[#62736f] focus-visible:outline-none focus:border-[#0f5d4e] focus:ring-0',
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

  if (!label && !hint && !error) return input;
  return (
    <div className="w-full space-y-2">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#172c29]">
          {label}
        </label>
      )}
      {input}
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
