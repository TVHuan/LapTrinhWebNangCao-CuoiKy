import { notFound } from 'next/navigation';
import type { CvDocument } from '@ltwnc/shared/client';
import { requireUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
import { CvBuilderLoader } from '@/features/cv-studio/components/cv-builder-loader';
import type { Locale } from '@/lib/routes';

export default async function CvBuilderPage({
  params,
}: {
  params: Promise<{ locale: Locale; id: string }>;
}) {
  const { locale, id } = await params;
  const { token } = await requireUser(['CANDIDATE'], locale);

  let doc: CvDocument;
  try {
    doc = await apiData<CvDocument>(`/me/cv-documents/${id}`, { token, locale });
  } catch (error) {
    if (error instanceof ApiRequestError && error.statusCode === 404) {
      notFound();
    }
    throw error;
  }

  return <CvBuilderLoader locale={locale} initialDoc={doc} />;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'vi' ? 'Thiết kế CV | InternPath' : 'CV Builder | InternPath',
    robots: { index: false, follow: false },
  };
}
