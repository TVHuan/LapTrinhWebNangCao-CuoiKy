import { Badge } from './badge';

import type { BadgeTone } from './badge';

export interface StatusBadgeProps {
  /** Raw status value from the API, used as the lookup key. */
  status: string;
  /** Localised text to display; falls back to the raw status. */
  label?: string;
  /** Extra tone overrides, merged over the defaults. */
  tones?: Partial<Record<string, BadgeTone>>;
  className?: string;
}

const DEFAULT_TONES: Record<string, BadgeTone> = {
  DRAFT: 'neutral',
  PENDING: 'warning',
  PUBLISHED: 'success',
  CLOSED: 'neutral',
  APPROVED: 'success',
  REJECTED: 'danger',
  HIDDEN: 'danger',
  ACTIVE: 'success',
  LOCKED: 'danger',
  SUBMITTED: 'info',
  REVIEWING: 'warning',
  INTERVIEW: 'info',
  PASSED: 'success',
  FAILED: 'danger',
  WITHDRAWN: 'neutral',
};

export function StatusBadge({ status, label, tones, className }: StatusBadgeProps) {
  const tone = tones?.[status] ?? DEFAULT_TONES[status] ?? 'neutral';
  return (
    <Badge tone={tone} className={className} data-status={status}>
      {label ?? status}
    </Badge>
  );
}
