import type { PublicPageIdentity } from '@ltwnc/shared';
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { apiData } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
// Auth.js writes rotated JWT cookies here. Server layouts/actions independently verify backend identity.
export const proxy = auth(async (request) => {
  const { pathname, search } = request.nextUrl;
  // Route handler /api/* chỉ cần proxy chạy auth() để token xoay vòng được ghi vào cookie:
  // auth() gọi trong route handler làm mới token nhưng không ghi được cookie, lần sau trình duyệt
  // gửi lại refresh token cũ, API coi là dùng lại và thu hồi cả phiên (bị đăng xuất sau ~15 phút).
  if (pathname.startsWith('/api/')) return NextResponse.next();
  const headers = new Headers(request.headers);
  // Never trust a browser-supplied identity header.
  headers.delete('x-public-page-identity');
  if (/^\/(login|register|dashboard)(\/|$)/.test(pathname))
    return NextResponse.redirect(
      new URL(`/vi${pathname.replace('/dashboard', '/candidate')}${search}`, request.url),
    );
  const match = pathname.match(
    /^\/(vi|en)\/(candidate|account|recruiter|admin|notifications)(?:\/|$)/,
  );
  const cvPrivate = pathname.match(/^\/(vi|en)\/cv(?:\/(?!templates(?:\/|$)).*)?$/);
  const protectedArea = match
    ? { locale: match[1], area: match[2] }
    : cvPrivate
      ? { locale: cvPrivate[1], area: 'candidate' }
      : null;
  if (protectedArea && (!request.auth?.user || request.auth.error))
    return NextResponse.redirect(
      new URL(
        `/${protectedArea.locale}/login?returnTo=${encodeURIComponent(pathname + search)}${
          request.auth?.error ? '&expired=1' : ''
        }`,
        request.url,
      ),
    );
  if (protectedArea && request.auth?.user) {
    const required =
      protectedArea.area === 'candidate'
        ? 'CANDIDATE'
        : protectedArea.area === 'recruiter'
          ? 'RECRUITER'
          : protectedArea.area === 'admin'
            ? 'ADMIN'
            : undefined;
    if (required && request.auth.user.role !== required)
      return NextResponse.redirect(
        new URL(
          protectedArea.locale === 'en' ? '/unauthorized?lang=en' : '/unauthorized',
          request.url,
        ),
      );
  }
  // Resolve canonical redirects before a loading boundary can flush a 200 streaming response.
  const detail = pathname.match(/^\/(vi|en)\/(jobs|companies)\/([^/]+)$/);
  if (detail && request.method === 'GET') {
    try {
      const item = await apiData<PublicPageIdentity>(
        `/${detail[2]}/${encodeURIComponent(decodeURIComponent(detail[3]))}/identity`,
        { locale: detail[1] },
      );
      if (item.canonicalSlug !== decodeURIComponent(detail[3]))
        return NextResponse.redirect(
          new URL(`/${detail[1]}/${detail[2]}/${item.canonicalSlug}${search}`, request.url),
          308,
        );
      headers.set(
        'x-public-page-identity',
        JSON.stringify({
          kind: detail[2],
          slug: decodeURIComponent(detail[3]),
          locale: detail[1],
          ...item,
        }),
      );
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 404) {
        // Rewrite về đúng route (slug không thể có thật) để trang 404 chạy với đúng ngôn ngữ.
        // Rewrite sang '/_not-found' từng khớp [locale] = "_not-found" và gọi API với lang sai.
        const response = NextResponse.rewrite(
          new URL(`/${detail[1]}/${detail[2]}/__khong-ton-tai__`, request.url),
          { status: 404 },
        );
        response.headers.set('X-Robots-Tag', 'noindex, follow');
        return response;
      }
      /* Transient upstream errors are handled by the page; do not turn outages into 404s. */
    }
  }
  return NextResponse.next({ request: { headers } });
});
export const config = {
  matcher: [
    '/login/:path*',
    '/register/:path*',
    '/dashboard/:path*',
    '/vi/:path*',
    '/en/:path*',
    // Route handler dùng phiên đăng nhập (xem ghi chú đầu hàm proxy).
    '/api/notifications/:path*',
    '/api/saved-jobs/:path*',
    '/api/application-notes/:path*',
    '/api/job-context/:path*',
    '/api/jobs/:path*',
  ],
};
