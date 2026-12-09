import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';

import './globals.css';
import './typography.css';

import { AppProvider } from '@/providers/app-provider';

// Be Vietnam Pro: thiết kế cho dấu tiếng Việt; next/font tự host file font lúc build.
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-be-vietnam',
});

export const viewport: Viewport = { themeColor: '#0f5d4e' };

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
    <html lang="vi" className={beVietnamPro.variable} suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <AppProvider>
          <a href="#main-content" className="skip-link">
            Bỏ qua điều hướng / Skip to content
          </a>
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
