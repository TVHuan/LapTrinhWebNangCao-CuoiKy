'use client';

import { ThemeProvider } from './theme-provider';
import { Toaster } from 'sonner';

export function AppProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      {/* Hiệu ứng hiện dần dùng CSS; "giảm chuyển động" của hệ điều hành được tôn trọng trong globals.css. */}
      {children}
      <Toaster position="top-right" richColors closeButton />
    </ThemeProvider>
  );
}
