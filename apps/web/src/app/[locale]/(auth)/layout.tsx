import { SiteHeader } from '@/components/layouts/public/site-header';
import { BrandMark } from '@/components/ui/brand-logo';
import type { Locale } from '@/lib/routes';
export const metadata = { robots: { index: false, follow: false } };
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  return (
    <>
      <SiteHeader locale={locale} />
      <main id="main-content" className="auth-section">
        <aside className="auth-story">
          <span className="eyebrow">
            {locale === 'vi' ? 'INTERNPATH · CHƯƠNG MỚI CỦA BẠN' : 'INTERNPATH · YOUR NEXT CHAPTER'}
          </span>
          <div className="mb-5 inline-flex" aria-hidden="true">
            <BrandMark size={48} />
          </div>
          <h2>
            {locale === 'vi' ? (
              <>
                Bước đầu nhỏ.
                <br />
                Khả năng vô hạn.
              </>
            ) : (
              <>
                One small step.
                <br />
                Endless possibilities.
              </>
            )}
          </h2>
          <p>
            {locale === 'vi'
              ? 'Mỗi hành trình sự nghiệp đều bắt đầu bằng một cơ hội. Tìm cơ hội của bạn hôm nay.'
              : 'Every career begins with an opportunity. Find yours today.'}
          </p>
        </aside>
        <div>{children}</div>
      </main>
    </>
  );
}
