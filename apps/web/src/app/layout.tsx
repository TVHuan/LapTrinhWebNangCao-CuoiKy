import type { Metadata } from 'next';
import { Suspense } from 'react';

import './globals.css';

import { NavigationFeedback } from '@/components/ui/navigation-feedback';
import { AppProvider } from '@/providers/app-provider';

export const metadata: Metadata = {
  title: {
    default: 'InternPath — Cơ hội thực tập',
    template: '%s | InternPath',
  },
  description: 'Khám phá cơ hội thực tập, xây dựng hồ sơ và kết nối với nhà tuyển dụng.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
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
          <AppProvider>
            <Suspense fallback={null}>
              <NavigationFeedback />
            </Suspense>
            <a href="#main-content" className="skip-link">
              Bỏ qua điều hướng / Skip to content
            </a>
            {children}
          </AppProvider>
        </Suspense>
      </body>
    </html>
  );
}
