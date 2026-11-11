import type { MetadataRoute } from 'next';
import { indexingEnabled, siteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  if (!indexingEnabled()) {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
    };
  }

  const base = siteUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/*/checkout', '/*/order/', '/*/request/', '/*/saved'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
