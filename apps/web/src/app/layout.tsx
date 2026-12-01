import type { Metadata } from 'next';
import { Suspense } from 'react';

import './globals.css';

import { AppProvider } from '@/providers/app-provider';

export const metadata: Metadata = {
  title: {
    default: 'Frontend Base',
    template: '%s | Frontend Base',
  },
  description: 'Reusable frontend architecture for team projects.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        {/* Redux generates internal action IDs; defer it beyond the static shell. */}
        <Suspense fallback={<p role="status">Đang tải...</p>}>
          <AppProvider>{children}</AppProvider>
        </Suspense>
      </body>
    </html>
  );
}
