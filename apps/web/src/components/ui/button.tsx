import { memo } from 'react';

import { cn } from '@/lib/utils';

import { Spinner } from './spinner';

import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner and disables the button while an action is in flight. */
  loading?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-[#087f6b] !text-white hover:bg-[#066956]',
  secondary: 'bg-[#edf7f3] !text-[#087f6b] hover:bg-[#dff1ea]',
  danger: 'bg-red-600 !text-white hover:bg-red-700',
  outline:
    'border border-[#e1e9e5] bg-white !text-[#172c29] hover:border-[#087f6b] hover:!text-[#087f6b]',
  ghost: '!text-[#172c29] hover:bg-[#edf7f3] hover:!text-[#087f6b]',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-3 text-base',
};

/** Shared button class builder for both `<Button>` and styled `<Link>` elements. */
export function buttonVariants({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition',
    'focus-visible:ring-2 focus-visible:ring-[#19a58d] focus-visible:ring-offset-2 focus-visible:outline-none',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export const Button = memo(function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonVariants({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
});
