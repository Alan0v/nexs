import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  // Workspace packages are consumed as TypeScript source (no build step).
  transpilePackages: ['@nexs/core', '@nexs/stitch', '@nexs/config'],
  // Keep firebase-admin out of the bundle; it is loaded from node_modules at runtime.
  serverExternalPackages: ['firebase-admin'],
};

export default withNextIntl(nextConfig);
