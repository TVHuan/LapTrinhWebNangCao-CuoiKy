'use client';
import { useLocale } from '@/providers/locale-provider';
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { t, locale } = useLocale();
  return (
    <div className="container section" role="alert">
      <div className="panel">
        <h1 className="text-2xl mb-4">{t.error}</h1>
        <p className="mb-6">
          {locale === 'vi'
            ? 'Vui lòng thử lại. Thay đổi chưa lưu vẫn được giữ trên thiết bị khi có nháp.'
            : 'Please try again. Any local profile draft remains on this device.'}
        </p>
        <button className="btn btn-primary" onClick={reset}>
          {t.retry}
        </button>
      </div>
    </div>
  );
}
