import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  // Workspace packages are consumed as TypeScript source (no build step).
  transpilePackages: ['@nexs/core', '@nexs/stitch', '@nexs/config', '@nexs/firebase'],
  // Keep firebase-admin out of the bundle; it is loaded from node_modules at runtime.
  serverExternalPackages: ['firebase-admin'],
  // Art and video rarely change: a month in the browser and CDN keeps download cost near zero.
  async headers() {
    const cached = [{ key: 'Cache-Control', value: 'public, max-age=2592000' }];
    return [
      { source: '/:folder(art|photos)/:path*', headers: cached },
      { source: '/video/:path*', headers: cached },
    ];
  },
  // Reference photos travel in a server action; a photo may be 5 MB, and the default cap is 1 MB.
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
};

export default withNextIntl(nextConfig);
