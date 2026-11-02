import { DEFAULT_LOCALE, getLocale } from '@nexs/config';
import { fontVariables } from './fonts';
import './globals.css';

// Rendered for unmatched URLs and invalid locales (outside any locale layout).
export default function NotFound() {
  const { code, dir } = getLocale(DEFAULT_LOCALE);
  return (
    <html lang={code} dir={dir} className={fontVariables}>
      <body className="grid min-h-dvh place-items-center p-8 text-center">
        <div>
          <h1 className="text-4xl">404</h1>
          <p className="mt-2 text-muted">Page not found.</p>
        </div>
      </body>
    </html>
  );
}
