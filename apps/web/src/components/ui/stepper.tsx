import { useId } from 'react';

import { cn } from '@/lib/utils';

export interface StepperStep {
  id: string;
  label: string;
}

export interface StepperProps {
  steps: ReadonlyArray<StepperStep>;
  currentIndex: number;
  className?: string;
}

export function Stepper({ steps, currentIndex, className }: StepperProps) {
  const listId = useId();
  return (
    <ol id={listId} aria-label="Progress" className={cn('flex flex-wrap gap-3', className)}>
      {steps.map((step, index) => {
        const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'todo';
        return (
          <li
            key={step.id}
            aria-current={state === 'current' ? 'step' : undefined}
            data-state={state}
            className="flex items-center gap-2 text-sm"
          >
            <span
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold',
                state === 'done' && 'border-[#087f6b] bg-[#087f6b] text-white',
                state === 'current' && 'border-[#15957b] bg-[#e9f4ed] text-[#087f6b]',
                state === 'todo' && 'border-[#cfdcd3] text-[#62736f]',
              )}
            >
              {index + 1}
            </span>
            <span className={cn(state === 'current' && 'font-semibold')}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
