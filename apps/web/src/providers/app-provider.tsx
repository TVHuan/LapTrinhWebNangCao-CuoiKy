'use client';

import { ReduxProvider } from './redux-provider';
import { ThemeProvider } from './theme-provider';

import { Toaster } from 'sonner';

export function AppProvider({ children }: { children: React.ReactNode }) {
  return (
    <ReduxProvider>
      <ThemeProvider>
        {children}
        <Toaster position="top-right" richColors />
      </ThemeProvider>
    </ReduxProvider>
  );
}
