'use client';

import { useLocale } from '@/providers/locale-provider';

export default function CvErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { t, locale } = useLocale();
  return (
    <div className="container section" role="alert">
      <div className="panel">
        <h1 className="mb-4 text-2xl">{t.error}</h1>
        <p className="mb-6">
          {locale === 'vi'
            ? 'Không thể tải dữ liệu CV lúc này. Vui lòng thử lại sau giây lát.'
            : 'Unable to load CV data right now. Please try again shortly.'}
        </p>
        <button className="btn btn-primary" onClick={reset}>
          {t.retry}
        </button>
      </div>
    </div>
  );
}
