import type { MetadataRoute } from 'next';
import { appUrl } from '@/lib/seo';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/unauthorized',
        '/*/candidate',
        '/*/cv/builder',
        '/*/account',
        '/*/recruiter',
        '/*/admin',
        '/*/notifications',
        '/*/login',
        '/*/register',
      ],
    },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
