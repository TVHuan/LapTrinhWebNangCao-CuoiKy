import { getHeaderUser } from '@/features/auth/header-user';

// Header của trang công khai lấy user ở client để trang được cache (ISR); route này luôn riêng tư.
export async function GET() {
  const user = await getHeaderUser();
  return Response.json({ user }, { headers: { 'Cache-Control': 'private, no-store' } });
}
