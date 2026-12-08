'use client';

import { useId, useRef, useState } from 'react';
import { FileText, UploadCloud, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { InputHTMLAttributes } from 'react';
import type { Locale } from '@/lib/routes';

export interface FileInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  hint?: string;
  error?: string;
  locale?: Locale;
  /** Compact inline picker (default) or richer drag-and-drop card (`dropzone`). */
  variant?: 'inline' | 'dropzone';
}

/**
 * Shared bilingual file input for forms that submit the selected file as FormData.
 * Replaces native browser English "Choose File / No file chosen" text with VI/EN labels.
 */
export function FileInput({
  label,
  hint,
  error,
  locale = 'vi',
  variant = 'inline',
  className,
  id,
  disabled,
  onChange,
  ...props
}: FileInputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const vi = locale === 'vi';

  const handleNativeChange: React.ChangeEventHandler<HTMLInputElement> = (event) => {
    const file = event.target.files?.[0];
    setSelectedFile(file ? { name: file.name, size: file.size } : null);
    onChange?.(event);
  };

  const handleDrop: React.DragEventHandler<HTMLDivElement> = (event) => {
    event.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (!file || !inputRef.current) return;
    const dt = new DataTransfer();
    dt.items.add(file);
    inputRef.current.files = dt.files;
    inputRef.current.dispatchEvent(new Event('change', { bubbles: true }));
    setSelectedFile({ name: file.name, size: file.size });
  };

  const clearFile = () => {
    if (!inputRef.current) return;
    inputRef.current.value = '';
    setSelectedFile(null);
    inputRef.current.dispatchEvent(new Event('change', { bubbles: true }));
  };

  return (
    <div className="w-full space-y-2">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#172c29]">
          {label}
        </label>
      )}

      <input
        {...props}
        ref={inputRef}
        id={fieldId}
        type="file"
        disabled={disabled}
        onChange={handleNativeChange}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={
          [props['aria-describedby'], error ? errorId : null, hint && !error ? hintId : null]
            .filter(Boolean)
            .join(' ') || undefined
        }
        className="sr-only"
      />

      {variant === 'dropzone' ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !disabled && inputRef.current?.click()}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-5 py-6 text-center transition-colors',
            dragOver
              ? 'border-[#087f6b] bg-[#edf7f3]'
              : 'border-[#b9cfc3] bg-[#fafcfb] hover:border-[#087f6b] hover:bg-[#f3faf7]',
            disabled && 'cursor-not-allowed opacity-50',
            error && 'border-red-500 bg-red-50/40',
            className,
          )}
        >
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#e6f5ef] text-[#087f6b]">
            <UploadCloud size={22} aria-hidden="true" />
          </div>
          {selectedFile ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-[#172c29] shadow-2xs ring-1 ring-[#d6e4dc]">
                <FileText size={15} className="text-[#087f6b]" />
                {selectedFile.name} ({Math.max(1, Math.round(selectedFile.size / 1024))} KB)
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  clearFile();
                }}
                aria-label={vi ? 'Bỏ chọn tệp' : 'Clear file'}
                className="rounded-lg p-1.5 text-[#62736f] hover:bg-red-50 hover:text-red-600"
              >
                <X size={15} />
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm font-semibold text-[#172c29]">
                {vi
                  ? 'Kéo thả tệp vào đây hoặc bấm để chọn tệp'
                  : 'Drag and drop a file here or click to browse'}
              </p>
              <span className="mt-2 inline-flex items-center rounded-lg border border-[#087f6b] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#087f6b]">
                {vi ? 'Chọn tệp từ máy tính' : 'Choose file'}
              </span>
            </>
          )}
        </div>
      ) : (
        <div
          className={cn(
            'flex min-h-11 w-full items-center gap-3 rounded-lg border border-[#cfdcd3] bg-white px-2 py-1.5 text-sm shadow-sm transition',
            disabled && 'cursor-not-allowed opacity-50',
            error && 'border-red-500',
            className,
          )}
        >
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="shrink-0 rounded-md bg-[#edf7f3] px-3 py-1.5 text-xs font-semibold text-[#087f6b] transition hover:bg-[#dff1ea] disabled:cursor-not-allowed"
          >
            {vi ? 'Chọn tệp' : 'Choose file'}
          </button>
          <span className="min-w-0 flex-1 truncate text-xs text-[#4b5f58]">
            {selectedFile
              ? `${selectedFile.name} (${Math.max(1, Math.round(selectedFile.size / 1024))} KB)`
              : vi
                ? 'Chưa chọn tệp nào'
                : 'No file chosen'}
          </span>
          {selectedFile && !disabled && (
            <button
              type="button"
              onClick={clearFile}
              aria-label={vi ? 'Bỏ chọn tệp' : 'Clear file'}
              className="rounded p-1 text-[#62736f] hover:bg-red-50 hover:text-red-600"
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {hint && !error && (
        <p id={hintId} className="text-xs text-[#62736f]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
