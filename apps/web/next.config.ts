import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');
const dev = process.env.NODE_ENV !== 'production';

// Everything is served from this site. Inline scripts stay allowed: Next's own bootstrap, the intro
// curtain and the JSON-LD are inline, and a nonce would make every page render per request.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self'",
  `connect-src 'self'${dev ? ' ws:' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(dev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const security = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  // Order and photo links carry a private token, so no address is ever passed on.
  { key: 'Referrer-Policy', value: 'no-referrer' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Workspace packages are consumed as TypeScript source (no build step).
  transpilePackages: ['@nexs/core', '@nexs/stitch', '@nexs/config', '@nexs/firebase'],
  // Keep firebase-admin out of the bundle; it is loaded from node_modules at runtime.
  serverExternalPackages: ['firebase-admin'],
  // Art and video rarely change: a month in the browser and CDN keeps download cost near zero.
  async headers() {
    const cached = [{ key: 'Cache-Control', value: 'public, max-age=2592000' }];
    return [
      { source: '/:path*', headers: security },
      { source: '/:folder(art|photos)/:path*', headers: cached },
      { source: '/video/:path*', headers: cached },
    ];
  },
  // Reference photos travel in a server action; a photo may be 5 MB, and the default cap is 1 MB.
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
};

export default withNextIntl(nextConfig);
