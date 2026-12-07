'use client';

import { useFormStatus } from 'react-dom';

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
  const { pending } = useFormStatus();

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
