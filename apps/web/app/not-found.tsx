import type { Metadata } from 'next';
import Link from 'next/link';
import { brand, DEFAULT_LOCALE, getLocale } from '@nexs/config';
import { fontVariables } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: `404 · ${brand.name}`,
  robots: { index: false, follow: false },
};

// Rendered for unmatched URLs and invalid locales (outside any locale layout).
export default function NotFound() {
  const { code, dir } = getLocale(DEFAULT_LOCALE);
  return (
    <html lang={code} dir={dir} className={fontVariables}>
      <body className="grid min-h-dvh place-items-center p-8 text-center">
        <div>
          <h1 className="text-4xl">404</h1>
          <p className="mt-2 text-muted">Page not found.</p>
          <Link href={`/${DEFAULT_LOCALE}`} className="mt-4 inline-block underline underline-offset-4">
            {brand.name}
          </Link>
        </div>
      </body>
    </html>
  );
}
