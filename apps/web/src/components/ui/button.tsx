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
  primary: 'bg-[#0f5d4e] !text-white hover:bg-[#0b4a3e]',
  secondary: 'bg-[#ecf3ef] !text-[#0f5d4e] hover:bg-[#e2ede7]',
  danger: 'bg-red-600 !text-white hover:bg-red-700',
  outline:
    'border border-[#e1e9e5] bg-white !text-[#172c29] hover:border-[#0f5d4e] hover:!text-[#0f5d4e]',
  ghost: '!text-[#172c29] hover:bg-[#ecf3ef] hover:!text-[#0f5d4e]',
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
    'focus-visible:ring-2 focus-visible:ring-[#2f8a74] focus-visible:ring-offset-2 focus-visible:outline-none',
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
