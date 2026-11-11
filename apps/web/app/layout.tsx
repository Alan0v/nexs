import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getMetadataBase } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
};

// The real root layout (<html>/<body>) lives in app/[locale]/layout.tsx so that
// `lang` and `dir` can be set per locale. This pass-through is required by next-intl
// so that app/not-found.tsx can render its own document.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
