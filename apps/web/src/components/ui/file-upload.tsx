'use client';

import { useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import type { ChangeEvent } from 'react';
import type { Locale } from '@/lib/routes';

export interface FileUploadProps {
  label: string;
  accept?: string;
  maxSizeBytes?: number;
  /** Message builder for client-side validation failures. */
  messages?: { tooLarge: string; wrongType: string };
  onSelect: (file: File) => void;
  error?: string;
  disabled?: boolean;
  locale?: Locale;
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
  locale,
  className,
}: FileUploadProps) {
  const id = useId();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const resolvedLocale: Locale = locale ?? (pathname?.startsWith('/en') ? 'en' : 'vi');
  const vi = resolvedLocale === 'vi';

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
    setSelectedName(file.name);
    onSelect(file);
  }

  const shownError = error ?? localError;

  return (
    <div className={cn('space-y-2', className)}>
      <label htmlFor={id} className="block text-sm font-medium text-[#172c29]">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={handleChange}
        aria-invalid={Boolean(shownError)}
        className="sr-only"
      />
      <div
        className={cn(
          'flex min-h-11 w-full items-center gap-3 rounded-lg border border-[#cfdcd3] bg-white px-2 py-1.5 text-sm shadow-sm transition',
          disabled && 'cursor-not-allowed opacity-50',
          shownError && 'border-red-500',
        )}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="shrink-0 rounded-md bg-[#ecf3ef] px-3 py-1.5 text-xs font-semibold text-[#0f5d4e] transition hover:bg-[#e2ede7] disabled:cursor-not-allowed"
        >
          {vi ? 'Chọn tệp' : 'Choose file'}
        </button>
        <span className="min-w-0 flex-1 truncate text-xs text-[#4b5f58]">
          {selectedName ?? (vi ? 'Chưa chọn tệp nào' : 'No file chosen')}
        </span>
      </div>
      {shownError && (
        <p role="alert" className="text-xs text-red-600">
          {shownError}
        </p>
      )}
    </div>
  );
}
