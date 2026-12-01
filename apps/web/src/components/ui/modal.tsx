'use client';

import { createContext, useContext, useState } from 'react';

import type { ReactNode } from 'react';

interface ModalContextType {
  open: boolean;
  setOpen: (value: boolean) => void;
}

const ModalContext = createContext<ModalContextType | null>(null);

function useModal() {
  const context = useContext(ModalContext);

  if (!context) {
    throw new Error('Modal components must be used inside Modal.Root');
  }

  return context;
}

function Root({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return <ModalContext.Provider value={{ open, setOpen }}>{children}</ModalContext.Provider>;
}

function Trigger({ children }: { children: ReactNode }) {
  const { setOpen } = useModal();

  return <div onClick={() => setOpen(true)}>{children}</div>;
}

function Content({ children }: { children: ReactNode }) {
  const { open, setOpen } = useModal();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          setOpen(false);
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900"
      >
        {children}
      </div>
    </div>
  );
}

function Title({ children }: { children: ReactNode }) {
  return <h2 className="mb-4 text-xl font-semibold">{children}</h2>;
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
