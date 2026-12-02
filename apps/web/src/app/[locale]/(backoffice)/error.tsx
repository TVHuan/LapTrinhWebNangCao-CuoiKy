'use client';

import { Button } from '@/components/ui/button';

export default function BackofficeError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-xl border border-red-200 bg-white p-6 text-center dark:border-red-900 dark:bg-slate-900">
      <h2 className="text-lg font-semibold text-red-600">Something went wrong</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">{error.message}</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
