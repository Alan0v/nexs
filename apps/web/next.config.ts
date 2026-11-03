import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  // Workspace packages are consumed as TypeScript source (no build step).
  transpilePackages: ['@nexs/core', '@nexs/stitch', '@nexs/config', '@nexs/firebase'],
  // Keep firebase-admin out of the bundle; it is loaded from node_modules at runtime.
  serverExternalPackages: ['firebase-admin'],
  // Reference photos travel in a server action; a photo may be 5 MB, and the default cap is 1 MB.
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
};

export default withNextIntl(nextConfig);
