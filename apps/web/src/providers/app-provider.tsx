'use client';

import { ThemeProvider } from './theme-provider';

import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';

export function AppProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      {/* Người dùng bật "giảm chuyển động" trong hệ điều hành thì tắt hiệu ứng trượt. */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
      <Toaster position="top-right" richColors closeButton />
    </ThemeProvider>
  );
}
