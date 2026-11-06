'use client';

import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { Knot } from '@/components/brand/Knot';
import { Wordmark } from '@/components/brand/Wordmark';
import { BagIcon, HeartIcon, MenuIcon, SearchIcon } from '@/components/ui/icons';
import { IconButton } from '@/components/ui/IconButton';
import { Link } from '@/i18n/navigation';
import { useBag } from '@/lib/stores/cart-store';
import { useUiStore } from '@/lib/stores/ui-store';
import { useWishStore } from '@/lib/stores/wish-store';
import { LanguageMenu } from './LanguageMenu';
import { RegionMenu } from './RegionMenu';
import { ShopMenu } from './ShopMenu';

const navItem =
  'inline-flex items-center gap-1.5 rounded-full border-0 bg-transparent px-3.5 py-2.5 text-[.95rem] font-medium no-underline hover:bg-sunk';

const countDot = 'absolute end-px top-[3px] grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-[5px] text-[.7rem] font-bold text-on-accent tabular-nums';

/** Sticky header: logo, main navigation with the shop mega menu, and the shopper's actions. */
export function Header() {
  const t = useTranslations();
  const { count } = useBag();
  const savedCount = useWishStore((s) => s.ids.length);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const setMenuOpen = useUiStore((s) => s.setMenuOpen);
  const setCartOpen = useUiStore((s) => s.setCartOpen);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-[14px]">
      <div className="wrap grid h-[68px] grid-cols-[1fr_auto_1fr] items-center gap-4 max-[900px]:grid-cols-[auto_1fr_auto]">
        <div className="flex items-center gap-1">
          <IconButton label={t('nav.menu')} onClick={() => setMenuOpen(true)} className="min-[901px]:hidden">
            <MenuIcon />
          </IconButton>
          <Link
            href="/"
            aria-label={t('site.title')}
            className="inline-flex items-center gap-2.5 justify-self-start text-[1.2rem] no-underline"
          >
            <Knot className="size-[30px]" data-knot-source />
            <Wordmark />
          </Link>
        </div>

        <nav aria-label={t('nav.main')} className="flex gap-1.5 max-[900px]:hidden">
          <Link href="/#shop" className={navItem}>
            {t('nav.new')}
          </Link>
          <ShopMenu itemClass={navItem} />
          <Link href="/studio" className={navItem}>
            {t('nav.studio')}
          </Link>
          <Link href="/about" className={navItem}>
            {t('nav.story')}
          </Link>
        </nav>

        <div className="flex items-center justify-end gap-0.5 justify-self-end">
          <IconButton label={t('nav.search')} onClick={() => setSearchOpen(true)}>
            <SearchIcon />
          </IconButton>
          <Suspense fallback={null}>
            <LanguageMenu />
          </Suspense>
          <RegionMenu />
          <Link href="/saved" aria-label={t('saved.nav')} data-testid="saved-link" className="relative inline-grid size-[42px] flex-none place-items-center rounded-full hover:bg-sunk">
            <HeartIcon />
            <span hidden={savedCount === 0} data-testid="saved-count" className={countDot}>
              {savedCount}
            </span>
          </Link>
          <IconButton label={t('nav.bag')} onClick={() => setCartOpen(true)} className="relative" data-bag-button>
            <BagIcon />
            <span
              data-testid="bag-count"
              hidden={count === 0}
              className={countDot}
            >
              {count}
            </span>
          </IconButton>
        </div>
      </div>
    </header>
  );
}
