// Next.js 16 renamed `middleware.ts` to `proxy.ts`. next-intl's middleware works unchanged.
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Match everything except API routes, Next internals, metadata routes, and files with an extension.
  matcher: ['/((?!api|trpc|_next|_vercel|opengraph-image|twitter-image|apple-icon|.*\\..*).*)'],
};
