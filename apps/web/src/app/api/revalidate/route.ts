import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { REVALIDATE_SECRET_HEADER } from '@ltwnc/shared';
import { revalidateSchema } from '@/lib/revalidate';
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET,
    provided = request.headers.get(REVALIDATE_SECRET_HEADER);
  if (
    !secret ||
    !provided ||
    Buffer.byteLength(secret) !== Buffer.byteLength(provided) ||
    !timingSafeEqual(Buffer.from(secret), Buffer.from(provided))
  )
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  if (Number(request.headers.get('content-length') ?? 0) > 16384)
    return Response.json({ error: 'Payload too large' }, { status: 413 });
  const text = await request.text();
  if (text.length > 16384) return Response.json({ error: 'Payload too large' }, { status: 413 });
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const parsed = revalidateSchema.safeParse(payload);
  if (!parsed.success) return Response.json({ error: 'Invalid tags' }, { status: 400 });
  const tags = new Set(parsed.data.tags);
  // Details also use list tags so a webhook by entity ID invalidates every cached translation.
  if ([...tags].some((t) => t.startsWith('job:'))) tags.add('jobs:list');
  if ([...tags].some((t) => t.startsWith('company:'))) {
    tags.add('companies:list');
    tags.add('jobs:list');
  }
  tags.forEach((tag) => revalidateTag(tag, { expire: 0 }));
  return Response.json({ revalidated: true });
}
