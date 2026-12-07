import { getJobContext } from '@/features/candidate/job-context';
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const slug = query.get('slug');
  if (!slug || slug.length > 200) return Response.json({ error: 'Invalid slug' }, { status: 400 });
  const context = await getJobContext(query.get('lang') === 'en' ? 'en' : 'vi', slug);
  return Response.json(context, { headers: { 'Cache-Control': 'private, no-store' } });
}
