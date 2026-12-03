import { cn } from '@/lib/utils';

import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#d2dfd7] bg-white p-8 text-center',
        className,
      )}
    >
      <p className="text-base font-semibold text-[#172c29]">{title}</p>
      {description && <p className="text-sm text-[#62736f]">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
