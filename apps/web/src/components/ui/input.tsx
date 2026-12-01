import type { InputHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className, id, ...props }: InputProps) {
  return (
    <div className="w-full space-y-2">
      {label && (
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
      )}

      <input
        id={id}
        className={cn(
          'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none transition',
          'placeholder:text-slate-400',
          'focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'dark:border-slate-700 dark:bg-slate-900',
          error && 'border-red-500 focus:border-red-500',
          className,
        )}
        aria-invalid={Boolean(error)}
        {...props}
      />

      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
