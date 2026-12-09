import { cn } from '@/lib/utils';

import type { ReactNode } from 'react';

export interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  className?: string;
}

export function StatCard({ label, value, hint, icon, className }: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#e1e9e5] bg-white p-5 shadow-xs transition hover:border-[#b7d8cb] hover:shadow-sm',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#546b61]">{label}</p>
        {icon && <span className="text-[#087f6b]">{icon}</span>}
      </div>
      <p className="mt-2.5 text-3xl font-bold tracking-tight text-[#087f6b] tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-[#62736f]">{hint}</p>}
    </div>
  );
}
