'use client';

import { useEffect, useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { locales } from '@nexs/config';
import { GlobeIcon } from '@/components/ui/icons';
import { Link } from '@/i18n/navigation';
import { shortLabel } from '@/lib/locale-labels';
import { useLocaleHref } from './use-locale-href';

/** Language dropdown. Each entry links to the same page in that language. */
export function LanguageMenu() {
  const t = useTranslations('localeSwitcher');
  const current = useLocale();
  const href = useLocaleHref();
  const root = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (e: Event) => {
      if (e.target instanceof Node && !root.current?.contains(e.target)) root.current?.removeAttribute('open');
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') root.current?.removeAttribute('open');
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  return (
    <details ref={root} className="group relative max-[640px]:hidden">
      <summary
        aria-label={t('label')}
        className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full px-3 py-[9px] text-[.85rem] font-semibold hover:bg-sunk group-open:bg-sunk [&::-webkit-details-marker]:hidden"
      >
        <GlobeIcon className="size-[18px]" />
        <span>{shortLabel(current)}</span>
      </summary>
      <ul className="absolute end-0 top-[calc(100%+6px)] z-[5] grid min-w-[190px] gap-0.5 rounded-[14px] border border-line bg-bg p-1.5 shadow-[0_18px_40px_-20px_rgb(0_0_0/.35)]">
        {locales.map(({ code, nativeName, dir }) => (
          <li key={code}>
            <Link
              href={href}
              locale={code}
              lang={code}
              hrefLang={code}
              dir={dir}
              aria-current={code === current ? 'true' : undefined}
              onClick={() => root.current?.removeAttribute('open')}
              className="flex justify-between gap-3 rounded-[10px] px-3 py-2.5 no-underline hover:bg-sunk aria-[current=true]:after:text-accent aria-[current=true]:after:content-['✓']"
            >
              <span>{nativeName}</span>
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
