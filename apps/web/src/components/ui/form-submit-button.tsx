'use client';

import { useFormStatus } from 'react-dom';

import { useFilterForm } from './filter-form';
import { Spinner } from './spinner';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface FormSubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  pendingLabel?: string;
  children: ReactNode;
}

export function FormSubmitButton({
  pendingLabel = 'Đang xử lý...',
  children,
  className,
  disabled,
  ...props
}: FormSubmitButtonProps) {
  const { pending: actionPending } = useFormStatus();
  const filterForm = useFilterForm();
  const pending = actionPending || Boolean(filterForm?.pending);

  return (
    <button
      {...props}
      type="submit"
      className={`form-submit-button ${className ?? ''}`.trim()}
      disabled={disabled || pending}
      aria-busy={pending}
    >
      {pending && <Spinner label={pendingLabel} />}
      {pending ? pendingLabel : children}
    </button>
  );
}
