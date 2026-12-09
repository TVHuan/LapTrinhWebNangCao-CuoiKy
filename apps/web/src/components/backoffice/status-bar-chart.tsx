'use client';

import { cn } from '@/lib/utils';

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  colorClass?: string;
}

export interface StatusBarChartProps {
  title: string;
  subtitle?: string;
  items: ReadonlyArray<BarDatum>;
  emptyText?: string;
  className?: string;
}

/** Accessible horizontal bar chart rendered with semantic HTML/CSS (no heavy runtime bundle). */
export function StatusBarChart({
  title,
  subtitle,
  items,
  emptyText = 'No data',
  className,
}: StatusBarChartProps) {
  const maxValue = Math.max(1, ...items.map((item) => item.value));

  return (
    <section
      aria-label={title}
      className={cn('rounded-2xl border border-[#e1e9e5] bg-white p-5 shadow-xs', className)}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-[#172c29]">{title}</h2>
        {subtitle && (
          <span className="rounded-full bg-[#f3f6f4] px-2.5 py-0.5 text-xs font-medium text-[#546b61]">
            {subtitle}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-[#62736f]">{emptyText}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const pct = Math.round((item.value / maxValue) * 100);
            return (
              <li key={item.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#172c29]">{item.label}</span>
                  <span className="font-semibold tabular-nums text-[#087f6b]">{item.value}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e7eee8]">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      item.colorClass ?? 'bg-[#087f6b]',
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
