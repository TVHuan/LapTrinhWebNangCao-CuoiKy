import type { PublicJobDetail } from '@ltwnc/shared';
import { apiData } from '@/lib/api/server';
import type { Locale } from '@/lib/routes';

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!slug || slug.length > 200) {
    return Response.json({ error: 'Invalid slug' }, { status: 400 });
  }
  const langParam = new URL(request.url).searchParams.get('lang');
  const locale: Locale = langParam === 'en' ? 'en' : 'vi';

  try {
    const detail = await apiData<PublicJobDetail>(`/jobs/${encodeURIComponent(slug)}`, {
      locale,
      revalidate: 120,
    });
    return Response.json(
      {
        descriptionHtml: detail.descriptionHtml,
        description: detail.description,
        requirementsHtml: detail.requirementsHtml,
        quantity: detail.quantity,
        address: detail.address,
        expiresAt: detail.expiresAt,
        isAcceptingApplications: detail.isAcceptingApplications,
      },
      { headers: { 'Cache-Control': 'public, max-age=120' } },
    );
  } catch {
    return Response.json({ error: 'Not found' }, { status: 404 });
  }
}
