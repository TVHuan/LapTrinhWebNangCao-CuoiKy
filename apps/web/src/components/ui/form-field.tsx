'use client';

import { useId, useState } from 'react';
import { Input, type InputProps } from './input';
import { cn } from '@/lib/utils';
import type { FormHTMLAttributes, ReactNode } from 'react';
import type { Locale } from '@/lib/routes';

export interface BaseFormProps extends FormHTMLAttributes<HTMLFormElement> {
  children: ReactNode;
}

/** Shared base `<Form>` container with consistent spacing. */
export function Form({ className, children, ...props }: BaseFormProps) {
  return (
    <form className={cn('space-y-4', className)} {...props}>
      {children}
    </form>
  );
}

export interface FormFieldProps extends Omit<InputProps, 'title'> {
  /** Field label/title displayed above the control. */
  title: string;
  placeholder?: string;
  /** Marks the field as required and shows a red asterisk. */
  required?: boolean;
  /** Custom validation message shown when `required` is true and the value is empty. */
  requiredMessage?: string;
  hint?: string;
  error?: string;
  locale?: Locale;
  containerClassName?: string;
  /** Optional custom control instead of the default `<Input>`. */
  children?: ReactNode;
}

/**
 * Shared FormField primitive with title, placeholder, `required` rule + custom `requiredMessage`,
 * accessible error/hint linking, and support for custom inputs.
 */
export function FormField({
  title,
  placeholder,
  required = false,
  requiredMessage,
  hint,
  error,
  locale = 'vi',
  className,
  containerClassName,
  id,
  onInvalid,
  onChange,
  onBlur,
  children,
  ...props
}: FormFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const [localError, setLocalError] = useState<string | null>(null);

  const defaultRequiredMsg =
    requiredMessage ??
    (locale === 'vi'
      ? `Vui lòng nhập ${title.toLowerCase()}.`
      : `Please enter ${title.toLowerCase()}.`);

  const activeError = error ?? localError ?? undefined;

  return (
    <div className={cn('w-full space-y-1.5', containerClassName)}>
      <label htmlFor={fieldId} className="block text-sm font-medium text-[#172c29]">
        <span>{title}</span>
        {required && (
          <span className="ml-1 text-red-600" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {children ?? (
        <Input
          {...props}
          id={fieldId}
          placeholder={placeholder}
          required={required}
          error={activeError}
          aria-describedby={
            [
              props['aria-describedby'],
              activeError ? errorId : null,
              hint && !activeError ? hintId : null,
            ]
              .filter(Boolean)
              .join(' ') || undefined
          }
          onInvalid={(e) => {
            if (required && !e.currentTarget.value.trim()) {
              e.currentTarget.setCustomValidity(defaultRequiredMsg);
              setLocalError(defaultRequiredMsg);
            }
            onInvalid?.(e);
          }}
          onChange={(e) => {
            e.currentTarget.setCustomValidity('');
            if (localError) setLocalError(null);
            onChange?.(e);
          }}
          onBlur={(e) => {
            if (required && !e.currentTarget.value.trim()) {
              setLocalError(defaultRequiredMsg);
            }
            onBlur?.(e);
          }}
          className={className}
        />
      )}

      {hint && !activeError && (
        <p id={hintId} className="text-xs text-[#62736f]">
          {hint}
        </p>
      )}
      {activeError && !children && null}
      {activeError && children && (
        <p id={errorId} role="alert" className="text-xs text-red-600">
          {activeError}
        </p>
      )}
    </div>
  );
}
