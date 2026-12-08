'use client';

import dynamic from 'next/dynamic';
import type { CvDocument, Locale } from '@ltwnc/shared/client';

const CvBuilderClient = dynamic(
  () => import('./cv-builder-client').then((mod) => mod.CvBuilderClient),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[calc(100vh-72px)] items-center justify-center bg-[#eef2f6]">
        <div className="rounded-2xl border border-[#e2e8f0] bg-white px-6 py-4 text-sm font-semibold text-[#475569] shadow-xs">
          Đang tải trình thiết kế CV Studio...
        </div>
      </div>
    ),
  },
);

export function CvBuilderLoader({
  locale,
  initialDoc,
}: {
  locale: Locale;
  initialDoc: CvDocument;
}) {
  return <CvBuilderClient locale={locale} initialDoc={initialDoc} />;
}
