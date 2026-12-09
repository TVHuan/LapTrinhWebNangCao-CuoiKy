import { useId } from 'react';
import { cn } from '@/lib/utils';

type BrandLogoSize = 'sm' | 'md' | 'lg';

const MARK_SIZES: Record<BrandLogoSize, number> = {
  sm: 30,
  md: 36,
  lg: 44,
};

const TEXT_CLASSES: Record<BrandLogoSize, string> = {
  sm: 'text-[20px]',
  md: 'text-[23px]',
  lg: 'text-[28px]',
};

/**
 * Biểu tượng mũi tên đường dẫn (Internpath) trên nền vuông bo góc gradient xanh ngọc.
 */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  const gradId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('shrink-0 drop-shadow-[0_2px_6px_rgba(0,125,99,0.22)]', className)}
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00B685" />
          <stop offset="100%" stopColor="#007A60" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill={`url(#${gradId})`} />
      <path
        d="M9.5 29.8C11.4 24.4 14.9 21.1 20.6 19.3C22.8 18.6 24.7 17.5 26.3 15.8"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M19.5 13.5H27.2V21.2"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Logo hoàn chỉnh gồm biểu tượng và chữ Internpath.
 */
export function BrandLogo({
  size = 'md',
  showWordmark = true,
  className,
}: {
  size?: BrandLogoSize;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <BrandMark size={MARK_SIZES[size]} />
      {showWordmark && (
        <span
          className={cn(
            'font-extrabold tracking-[-0.035em] leading-none text-[#0f242c]',
            TEXT_CLASSES[size],
          )}
        >
          Intern<span className="text-[#0f5d4e]">path</span>
        </span>
      )}
    </span>
  );
}
