'use client';

import { Suspense } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getRegion, locales, regions } from '@nexs/config';
import { Knot } from '@/components/brand/Knot';
import { Wordmark } from '@/components/brand/Wordmark';
import { CloseIcon } from '@/components/ui/icons';
import { Drawer } from '@/components/ui/Drawer';
import { IconButton } from '@/components/ui/IconButton';
import { Link } from '@/i18n/navigation';
import { useSetRegion } from '@/lib/shop/use-set-region';
import { useUiStore } from '@/lib/stores/ui-store';
import { useLocaleHref } from './use-locale-href';

const item = 'rounded-xl px-2.5 py-3.5 text-start text-[1.15rem] font-semibold no-underline hover:bg-sunk';

function LanguageChips({ onPick }: { onPick: () => void }) {
  const t = useTranslations('localeSwitcher');
  const current = useLocale();
  const href = useLocaleHref();
  return (
    <ul aria-label={t('label')} className="mt-5 flex flex-wrap gap-1.5">
      {locales.map(({ code, nativeName, dir }) => (
        <li key={code}>
          <Link
            href={href}
            locale={code}
            lang={code}
            hrefLang={code}
            dir={dir}
            aria-current={code === current ? 'true' : undefined}
            onClick={onPick}
            className="block rounded-full border border-line px-3 py-[7px] no-underline aria-[current=true]:bg-coal aria-[current=true]:text-snow"
          >
            {nativeName}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function RegionChips({ onPick }: { onPick: () => void }) {
  const t = useTranslations('regions');
  const { regionId, setRegion } = useSetRegion();
  return (
    <ul aria-label={t('label')} className="mt-3 flex flex-wrap gap-1.5">
      {regions.map(({ id }) => (
        <li key={id}>
          <button
            type="button"
            aria-current={id === regionId ? 'true' : undefined}
            onClick={() => {
              setRegion(id);
              onPick();
            }}
            className="rounded-full border border-line bg-transparent px-3 py-[7px] aria-[current=true]:bg-coal aria-[current=true]:text-snow"
          >
            {t(id)} · {getRegion(id).currency}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The navigation sheet used under 900px. */
export function MobileMenu() {
  const t = useTranslations();
  const open = useUiStore((s) => s.menuOpen);
  const setOpen = useUiStore((s) => s.setMenuOpen);
  const close = () => setOpen(false);

  return (
    <Drawer open={open} onClose={() => setOpen(false)} aria-label={t('nav.menu')} className="w-[min(360px,88vw)]">
      <div className="px-5 pt-[calc(env(safe-area-inset-top,0px)+18px)] pb-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2.5 text-[1.2rem]">
            <Knot className="size-[30px]" />
            <Wordmark />
          </span>
          <IconButton label={t('common.close')} onClick={close}>
            <CloseIcon />
          </IconButton>
        </div>
        <nav aria-label={t('nav.main')} className="mt-[18px] grid gap-1">
          <Link href="/#shop" onClick={close} className={item}>
            {t('nav.new')}
          </Link>
          <Link href="/shop" onClick={close} className={item}>
            {t('nav.shop')}
          </Link>
          <Link href="/studio" onClick={close} className={item}>
            {t('nav.studio')}
          </Link>
          <Link href="/about" onClick={close} className={item}>
            {t('nav.story')}
          </Link>
          <Link href="/saved" onClick={close} className={item}>
            {t('saved.nav')}
          </Link>
        </nav>
        <Suspense fallback={null}>
          <LanguageChips onPick={close} />
        </Suspense>
        <RegionChips onPick={close} />
      </div>
    </Drawer>
  );
}
