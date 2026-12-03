'use client';

import { useId, useState } from 'react';

import { cn } from '@/lib/utils';

import type { ChangeEvent } from 'react';

export interface FileUploadProps {
  label: string;
  accept?: string;
  maxSizeBytes?: number;
  /** Message builder for client-side validation failures. */
  messages?: { tooLarge: string; wrongType: string };
  onSelect: (file: File) => void;
  error?: string;
  disabled?: boolean;
  className?: string;
}

/** Client-side pre-check only; the server stays the source of truth for validation. */
export function FileUpload({
  label,
  accept,
  maxSizeBytes,
  messages = { tooLarge: 'File is too large', wrongType: 'Unsupported file type' },
  onSelect,
  error,
  disabled,
  className,
}: FileUploadProps) {
  const id = useId();
  const [localError, setLocalError] = useState<string | null>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (accept) {
      const allowed = accept.split(',').map((item) => item.trim().toLowerCase());
      const name = file.name.toLowerCase();
      const ok = allowed.some((item) =>
        item.startsWith('.') ? name.endsWith(item) : file.type === item,
      );
      if (!ok) return setLocalError(messages.wrongType);
    }
    if (maxSizeBytes !== undefined && file.size > maxSizeBytes) {
      return setLocalError(messages.tooLarge);
    }

    setLocalError(null);
    onSelect(file);
  }

  const shownError = error ?? localError;

  return (
    <div className={cn('space-y-2', className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={handleChange}
        aria-invalid={Boolean(shownError)}
        className="block w-full text-sm text-[#172c29] file:mr-3 file:rounded-lg file:border-0 file:bg-[#edf7f3] file:px-3 file:py-2 file:font-medium file:text-[#087f6b]"
      />
      {shownError && (
        <p role="alert" className="text-xs text-red-600">
          {shownError}
        </p>
      )}
    </div>
  );
}
