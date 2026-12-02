import { cn } from '@/lib/utils';

export interface SpinnerProps {
  className?: string;
  /** Accessible label announced to screen readers. */
  label?: string;
}

export function Spinner({ className, label = 'Loading' }: SpinnerProps) {
  return (
    <span role="status" className="inline-flex items-center">
      <span
        aria-hidden="true"
        className={cn(
          'inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent',
          className,
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
