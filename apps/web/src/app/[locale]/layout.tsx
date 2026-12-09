import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/routes';
import { LocaleProvider } from '@/providers/locale-provider';
import { SavedJobsFloatingButton } from '@/features/candidate/saved-jobs-floating-button';
import { NativeValidationMessages } from '@/components/form/native-validation-messages';
export function generateStaticParams() {
  return [{ locale: 'vi' }, { locale: 'en' }];
}
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <LocaleProvider locale={locale}>
      <div lang={locale}>
        <a href="#main-content" className="skip-link">
          {locale === 'vi' ? 'Bỏ qua điều hướng' : 'Skip to content'}
        </a>
        {children}
        <SavedJobsFloatingButton locale={locale} />
        <NativeValidationMessages locale={locale} />
      </div>
    </LocaleProvider>
  );
}

// Locale is validated above. Disabling dynamicParams here also blocks new job slugs.
