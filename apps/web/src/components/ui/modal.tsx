'use client';

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/use-is-client';

interface ModalContextType {
  open: boolean;
  setOpen: (value: boolean) => void;
  titleId: string;
}

const ModalContext = createContext<ModalContextType | null>(null);

function useModal() {
  const context = useContext(ModalContext);

  if (!context) {
    throw new Error('Modal components must be used inside Modal.Root');
  }

  return context;
}

export interface ModalRootProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function Root({ children, open: controlledOpen, onOpenChange }: ModalRootProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const titleId = useId();
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  const setOpen = useCallback(
    (value: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(value);
      }
      onOpenChange?.(value);
    },
    [isControlled, onOpenChange],
  );

  return (
    <ModalContext.Provider value={{ open, setOpen, titleId }}>{children}</ModalContext.Provider>
  );
}

function Trigger({ children }: { children: ReactNode }) {
  const { setOpen } = useModal();

  return <div onClick={() => setOpen(true)}>{children}</div>;
}

function Content({ children, className }: { children: ReactNode; className?: string }) {
  const { open, setOpen, titleId } = useModal();
  const isClient = useIsClient();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    if (dialog) {
      const focusable = dialog.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      (focusable ?? dialog).focus();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open, setOpen]);

  if (!open || !isClient) return null;

  // Portal ra body để không bị kẹt trong stacking context của khối cha (sticky, transform...).
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c251e]/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          setOpen(false);
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[14px] border border-[#e1e9e5] bg-white p-6 text-[#172c29] shadow-xl outline-none',
          className,
        )}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

function Title({ children }: { children: ReactNode }) {
  const { titleId } = useModal();
  return (
    <h2 id={titleId} className="mb-4 text-xl font-semibold">
      {children}
    </h2>
  );
}

function Close({ children = 'Đóng' }: { children?: ReactNode }) {
  const { setOpen } = useModal();

  return (
    <button
      type="button"
      onClick={() => setOpen(false)}
      className="rounded-lg border px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
    >
      {children}
    </button>
  );
}

export const Modal = {
  Root,
  Trigger,
  Content,
  Title,
  Close,
};
